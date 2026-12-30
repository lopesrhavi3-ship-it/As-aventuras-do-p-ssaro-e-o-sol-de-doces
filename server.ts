import crypto from 'crypto';
import express from 'express';
import fs from 'fs';
import http from 'http';
import path from 'path';
import { fileURLToPath } from 'url';
import { WebSocket, WebSocketServer } from 'ws';
import { createServer as createViteServer } from 'vite';
import {
  MP_LANE_WIDTH,
  MP_ROPE_MAX_LEN,
  MP_ROPE_REST_LEN,
  normalizeRoomCode,
} from './src/game/mpTypes.ts';
import type {
  MpBirdState,
  MpCandyState,
  MpClientMessage,
  MpCoinState,
  MpHazardState,
  MpPlatformState,
  MpPlayerInfo,
  MpRoomStatus,
  MpServerMessage,
  MpWorldSnapshot,
} from './src/game/mpTypes.ts';
import {
  CANDY_LABELS,
  getLevelConfig,
  POWERUP_META,
} from './src/game/types.ts';
import type {
  CandyKind,
  PlanetVariant,
  PlatformKind,
  PowerUpType,
} from './src/game/types.ts';
import {
  CHAT_GLOBAL_CHANNEL,
  CHAT_MAX_NAME_LEN,
  CHAT_MAX_TEXT_LEN,
} from './src/game/chatTypes.ts';
import type {
  ChatClientMessage,
  ChatMessage,
  ChatServerMessage,
} from './src/game/chatTypes.ts';
import type {
  VoiceClientMessage,
  VoicePeerInfo,
  VoiceServerMessage,
} from './src/game/voiceTypes.ts';
import {
  generateTvCode,
  normalizeTvCode,
  sanitizeTvCommand,
  sanitizeTvHud,
} from './src/game/tvMirrorTypes.ts';
import type {
  TvClientMessage,
  TvHudSyncPayload,
  TvRole,
  TvServerMessage,
} from './src/game/tvMirrorTypes.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const GRAVITY = -1080;
const BASE_BOUNCE_VY = 720;
const SPRING_BOUNCE_VY = 1120;
const SUPER_JUMP_VY = 1480;
const FLAP_VY = 505;
const MAX_FALL_SPEED = -900;
const BIRD_RADIUS = 19;
const PIXELS_PER_METER = 16;

const CANDY_KINDS: CandyKind[] = ['donut', 'lollipop', 'gumdrop', 'worm'];
const POWERUP_TYPES: PowerUpType[] = ['shield', 'superJump', 'superSpeed'];
const PLANET_VARIANTS: PlanetVariant[] = [
  'earth',
  'mars',
  'saturn',
  'jupiter',
  'neptune',
  'venus',
  'moon',
  'nebula',
];

interface PlayerConn {
  slot: 0 | 1;
  ws: WebSocket;
  skinId: string;
  outfitId: string;
  move: number;
  targetX: number | null;
  flapBuffer: number;
  flapCooldown: number;
}

interface SimPlatform extends MpPlatformState {
  vx: number;
}

interface SimHazard extends MpHazardState {
  vx: number;
  minX: number;
  maxX: number;
  defeated: boolean;
}

interface RoomState {
  code: string;
  status: MpRoomStatus;
  players: [PlayerConn | null, PlayerConn | null];
  time: number;
  cameraY: number;
  oceanY: number;
  startY: number;
  maxAltitude: number;
  level: number;
  levelStartAltitude: number;
  score: number;
  runCoins: number;
  energy: number;
  highestSpawnedY: number;
  nextId: number;
  ropeTension: number;
  fallenSlot: 0 | 1 | null;
  fallDragging: boolean;
  dragTimer: number;
  pickupCombo: number;
  comboTimer: number;
  lastBroadcast: number;
  lastYankSound: number;
  birds: [MpBirdState, MpBirdState];
  platforms: SimPlatform[];
  candies: Array<MpCandyState & { collected: boolean }>;
  coins: Array<MpCoinState & { collected: boolean }>;
  hazards: SimHazard[];
}

const rooms = new Map<string, RoomState>();
const socketMeta = new WeakMap<WebSocket, { roomCode: string; slot: 0 | 1 }>();

function randomRoomCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i += 1) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return code;
}

function sendJson(ws: WebSocket, msg: MpServerMessage): void {
  if (ws.readyState === WebSocket.OPEN) {
    ws.send(JSON.stringify(msg));
  }
}

function broadcast(room: RoomState, msg: MpServerMessage): void {
  const raw = JSON.stringify(msg);
  for (const p of room.players) {
    if (p && p.ws.readyState === WebSocket.OPEN) {
      p.ws.send(raw);
    }
  }
}

function getPlayersInfo(room: RoomState): MpPlayerInfo[] {
  const out: MpPlayerInfo[] = [];
  for (const p of room.players) {
    if (p) {
      out.push({
        slot: p.slot,
        skinId: p.skinId,
        outfitId: p.outfitId,
        connected: p.ws.readyState === WebSocket.OPEN,
      });
    }
  }
  return out;
}

function createInitialBird(slot: 0 | 1, skinId: string, outfitId: string): MpBirdState {
  const offsetX = slot === 0 ? -44 : 44;
  return {
    slot,
    x: MP_LANE_WIDTH * 0.5 + offsetX,
    y: 162,
    vx: 0,
    vy: BASE_BOUNCE_VY,
    facing: slot === 0 ? 1 : -1,
    squashX: 1,
    squashY: 1,
    wingPhase: slot * Math.PI,
    skinId,
    outfitId,
    shield: 0,
    superJump: 0,
    superSpeed: 0,
    hitFlash: 0,
  };
}

function createRoom(code: string): RoomState {
  const room: RoomState = {
    code,
    status: 'waiting',
    players: [null, null],
    time: 0,
    cameraY: 0,
    oceanY: 46,
    startY: 120,
    maxAltitude: 0,
    level: 1,
    levelStartAltitude: 0,
    score: 0,
    runCoins: 0,
    energy: 100,
    highestSpawnedY: 112,
    nextId: 1,
    ropeTension: 0,
    fallenSlot: null,
    fallDragging: false,
    dragTimer: 0,
    pickupCombo: 0,
    comboTimer: 0,
    lastBroadcast: 0,
    lastYankSound: 0,
    birds: [
      createInitialBird(0, 'sky', 'none'),
      createInitialBird(1, 'red', 'none'),
    ],
    platforms: [],
    candies: [],
    coins: [],
    hazards: [],
  };
  return room;
}

function resetRoomForMatch(room: RoomState): void {
  const p0 = room.players[0];
  const p1 = room.players[1];
  room.status = 'playing';
  room.time = 0;
  room.cameraY = 0;
  room.oceanY = 46;
  room.startY = 120;
  room.maxAltitude = 0;
  room.level = 1;
  room.levelStartAltitude = 0;
  room.score = 0;
  room.runCoins = 0;
  room.energy = 100;
  room.highestSpawnedY = 112;
  room.nextId = 1;
  room.ropeTension = 0;
  room.fallenSlot = null;
  room.fallDragging = false;
  room.dragTimer = 0;
  room.pickupCombo = 0;
  room.comboTimer = 0;
  room.lastYankSound = 0;
  room.platforms = [];
  room.candies = [];
  room.coins = [];
  room.hazards = [];

  room.birds = [
    createInitialBird(0, p0?.skinId || 'sky', p0?.outfitId || 'none'),
    createInitialBird(1, p1?.skinId || 'red', p1?.outfitId || 'none'),
  ];

  // Wide cozy starter cloud beneath BOTH linked birds
  room.platforms.push({
    id: room.nextId++,
    x: MP_LANE_WIDTH * 0.5,
    y: 112,
    w: 220,
    h: 32,
    kind: 'cloud',
    planetVariant: 'earth',
    broken: false,
    bounceAnim: 0,
    hasSpring: false,
    vx: 0,
  });

  room.coins.push(
    { id: room.nextId++, x: MP_LANE_WIDTH * 0.5 - 32, y: 245, phase: 0, collected: false },
    { id: room.nextId++, x: MP_LANE_WIDTH * 0.5 + 32, y: 245, phase: 0.7, collected: false }
  );

  generateWorldUpTo(room, room.cameraY + 1500);
  sendSnapshot(room);
}

function estimateLevel(room: RoomState, alt: number): number {
  let rem = alt - room.levelStartAltitude;
  let lvl = room.level;
  for (let guard = 0; guard < 12; guard += 1) {
    const goal = getLevelConfig(lvl).altitudeGoal;
    if (rem >= goal) {
      rem -= goal;
      lvl += 1;
    } else {
      break;
    }
  }
  return lvl;
}

function generateWorldUpTo(room: RoomState, targetY: number): void {
  while (room.highestSpawnedY < targetY) {
    const approxAlt = Math.max(0, (room.highestSpawnedY - room.startY) / PIXELS_PER_METER);
    const predictedLevel = estimateLevel(room, approxAlt);
    const cfg = getLevelConfig(predictedLevel);

    const gap = cfg.gapMin + Math.random() * (cfg.gapMax - cfg.gapMin) * 0.92;
    const y = room.highestSpawnedY + gap;
    const w = cfg.usePlanets ? 96 + Math.random() * 34 : 106 + Math.random() * 36;
    const h = cfg.usePlanets ? 34 : 28;
    const margin = w * 0.5 + 14;
    const x = margin + Math.random() * Math.max(10, MP_LANE_WIDTH - margin * 2);

    let kind: PlatformKind = cfg.usePlanets ? 'planet' : 'cloud';
    let hasSpring = false;
    const roll = Math.random();
    if (!cfg.usePlanets) {
      if (roll < cfg.springChance) {
        kind = 'spring';
        hasSpring = true;
      } else if (roll < cfg.springChance + cfg.movingChance * 0.8) {
        kind = 'moving';
      } else if (roll < cfg.springChance + cfg.movingChance * 0.8 + cfg.fragileChance * 0.65) {
        kind = 'fragile';
      }
    } else if (roll < cfg.springChance) {
      hasSpring = true;
    }

    const planetVariant = PLANET_VARIANTS[(room.nextId + predictedLevel) % PLANET_VARIANTS.length];
    const movingVx = kind === 'moving' ? (Math.random() < 0.5 ? -1 : 1) * (54 + predictedLevel * 3.8) : 0;

    room.platforms.push({
      id: room.nextId++,
      x,
      y,
      w,
      h,
      kind,
      planetVariant,
      broken: false,
      bounceAnim: 0,
      hasSpring,
      vx: movingVx,
    });

    if (Math.random() < cfg.candyChance + 0.05) {
      const candyKind = CANDY_KINDS[Math.floor(Math.random() * CANDY_KINDS.length)];
      const rainbow = Math.random() < cfg.rainbowCandyChance;
      const powerUp = rainbow
        ? POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)]
        : undefined;
      room.candies.push({
        id: room.nextId++,
        x,
        y: y + h + 38,
        kind: candyKind,
        rainbow,
        powerUp,
        phase: Math.random() * Math.PI * 2,
        collected: false,
      });
    } else if (Math.random() < cfg.coinChance + 0.08) {
      const count = Math.random() < 0.5 ? 3 : 2;
      for (let i = 0; i < count; i += 1) {
        const cx = x + (i - (count - 1) / 2) * 28;
        const cy = y + h + 34 + (count === 3 && i === 1 ? 14 : 0);
        if (cx > 24 && cx < MP_LANE_WIDTH - 24) {
          room.coins.push({
            id: room.nextId++,
            x: cx,
            y: cy,
            phase: i * 0.6,
            collected: false,
          });
        }
      }
    }

    if (y > 460 && Math.random() < cfg.hazardChance * 0.85) {
      const hazardKind: SimHazard['kind'] = cfg.usePlanets
        ? 'meteor'
        : Math.random() < 0.52
          ? 'stormCloud'
          : 'grumpyBird';
      const dir = Math.random() < 0.5 ? 1 : -1;
      const hx = Math.max(40, Math.min(MP_LANE_WIDTH - 40, MP_LANE_WIDTH - x));
      const speed = hazardKind === 'meteor' ? 105 + predictedLevel * 4 : 44 + predictedLevel * 2.2;
      room.hazards.push({
        id: room.nextId++,
        x: hx,
        y: y + gap * 0.52,
        r: hazardKind === 'stormCloud' ? 22 : hazardKind === 'meteor' ? 18 : 17,
        kind: hazardKind,
        dir,
        vx: dir * speed,
        minX: 36,
        maxX: MP_LANE_WIDTH - 36,
        phase: Math.random() * Math.PI * 2,
        telegraph: 0.4,
        defeated: false,
      });
    }

    room.highestSpawnedY = y;
  }
}

function sendSnapshot(room: RoomState): void {
  const cfg = getLevelConfig(room.level);
  const minY = room.cameraY - 120;
  const maxY = room.cameraY + 980;
  const snap: MpWorldSnapshot = {
    roomCode: room.code,
    status: room.status,
    laneWidth: MP_LANE_WIDTH,
    time: room.time,
    cameraY: room.cameraY,
    oceanY: room.oceanY,
    score: Math.floor(room.score),
    runCoins: room.runCoins,
    energy: Math.round(room.energy),
    level: room.level,
    levelName: cfg.name,
    levelZone: cfg.zoneLabel,
    levelProgress: Math.max(0, Math.min(1, (room.maxAltitude - room.levelStartAltitude) / cfg.altitudeGoal)),
    altitude: Math.floor(room.maxAltitude),
    ropeTension: room.ropeTension,
    fallenSlot: room.fallenSlot,
    birds: room.birds.map((b) => ({ ...b })),
    platforms: room.platforms
      .filter((p) => !p.broken && p.y >= minY && p.y <= maxY)
      .map(({ vx: _vx, ...rest }) => rest),
    candies: room.candies
      .filter((c) => !c.collected && c.y >= minY && c.y <= maxY)
      .map(({ collected: _c, ...rest }) => rest),
    coins: room.coins
      .filter((c) => !c.collected && c.y >= minY && c.y <= maxY)
      .map(({ collected: _c, ...rest }) => rest),
    hazards: room.hazards
      .filter((h) => !h.defeated && h.y >= minY && h.y <= maxY)
      .map(({ vx: _vx, minX: _min, maxX: _max, defeated: _d, ...rest }) => rest),
  };
  broadcast(room, { type: 'state', snapshot: snap });
}

function stepRoom(room: RoomState, dt: number): void {
  if (room.status !== 'playing') return;

  room.time += dt;
  const cfg = getLevelConfig(room.level);

  // If one bird has ALREADY fallen into the ocean, drag the other bird straight down with the rope!
  if (room.fallDragging && room.fallenSlot !== null) {
    room.dragTimer += dt;
    const otherSlot: 0 | 1 = room.fallenSlot === 0 ? 1 : 0;
    const fallen = room.birds[room.fallenSlot];
    const other = room.birds[otherSlot];
    fallen.vy = Math.min(fallen.vy, -650);
    fallen.y += fallen.vy * dt;
    // Rope forcefully pulls partner down into the sea!
    other.x += (fallen.x - other.x) * Math.min(1, dt * 6);
    other.vy = Math.min(other.vy - 1800 * dt, -520);
    other.y += other.vy * dt;
    room.ropeTension = 1;

    if (other.y <= room.oceanY + 4 || room.dragTimer > 0.62) {
      broadcast(room, {
        type: 'event',
        name: 'splash',
        x: other.x,
        y: room.oceanY + 6,
      });
      room.status = 'gameover';
      room.fallDragging = false;
      sendSnapshot(room);
    }
    return;
  }

  // Shared energy drain
  const anyTurbo = room.birds[0].superSpeed > 0 || room.birds[1].superSpeed > 0;
  room.energy = Math.max(0, room.energy - cfg.energyDrainPerSec * (anyTurbo ? 0.25 : 1.05) * dt);

  if (room.comboTimer > 0) {
    room.comboTimer = Math.max(0, room.comboTimer - dt);
    if (room.comboTimer === 0) room.pickupCombo = 0;
  }

  // Move platforms
  for (const p of room.platforms) {
    if (p.kind === 'moving' && !p.broken) {
      p.x += p.vx * dt;
      const margin = p.w * 0.5 + 8;
      if (p.x < margin) {
        p.x = margin;
        p.vx = Math.abs(p.vx);
      } else if (p.x > MP_LANE_WIDTH - margin) {
        p.x = MP_LANE_WIDTH - margin;
        p.vx = -Math.abs(p.vx);
      }
    }
    if (p.bounceAnim > 0) p.bounceAnim = Math.max(0, p.bounceAnim - dt * 4.5);
  }

  // Update each bird
  for (const slot of [0, 1] as const) {
    const bird = room.birds[slot];
    const conn = room.players[slot];

    if (bird.shield > 0) bird.shield = Math.max(0, bird.shield - dt);
    if (bird.superJump > 0) bird.superJump = Math.max(0, bird.superJump - dt);
    if (bird.superSpeed > 0) bird.superSpeed = Math.max(0, bird.superSpeed - dt);
    if (bird.hitFlash > 0) bird.hitFlash = Math.max(0, bird.hitFlash - dt * 3.5);

    bird.wingPhase += dt * (bird.vy > 0 ? 18 : 9);
    bird.squashX += (1 - bird.squashX) * Math.min(1, dt * 11);
    bird.squashY += (1 - bird.squashY) * Math.min(1, dt * 11);

    const maxSpeedX = room.energy < 20 ? 310 : 405;
    if (conn) {
      if (conn.flapCooldown > 0) conn.flapCooldown -= dt;
      if (conn.flapBuffer > 0) {
        conn.flapBuffer -= dt;
        if (conn.flapCooldown <= 0 && bird.superSpeed <= 0) {
          const ef = room.energy > 12 ? 1 : 0.65;
          bird.vy = Math.max(bird.vy + FLAP_VY * 0.6, FLAP_VY * ef);
          room.energy = Math.max(0, room.energy - 3.5);
          bird.squashX = 0.84;
          bird.squashY = 1.22;
          conn.flapCooldown = 0.24;
          conn.flapBuffer = 0;
          broadcast(room, { type: 'event', name: 'flap', x: bird.x, y: bird.y - 10 });
        }
      }

      if (conn.move !== 0) {
        bird.vx += (conn.move * maxSpeedX - bird.vx) * Math.min(1, dt * 12);
      } else if (conn.targetX !== null) {
        const diff = conn.targetX - bird.x;
        const targetVx = Math.max(-maxSpeedX, Math.min(maxSpeedX, diff * 7.2));
        bird.vx += (targetVx - bird.vx) * Math.min(1, dt * 14);
      } else {
        bird.vx *= Math.pow(0.008, dt);
      }
    } else {
      bird.vx *= Math.pow(0.05, dt);
    }

    if (Math.abs(bird.vx) > 18) bird.facing = bird.vx > 0 ? 1 : -1;

    const prevY = bird.y;
    if (bird.superSpeed > 0) {
      bird.vy = 1140;
    } else {
      bird.vy += GRAVITY * dt;
      if (bird.vy < MAX_FALL_SPEED) bird.vy = MAX_FALL_SPEED;
    }

    bird.x += bird.vx * dt;
    bird.y += bird.vy * dt;

    // Soft walls in multiplayer so the rope doesn't snap across screen edges!
    if (bird.x < 22) {
      bird.x = 22;
      bird.vx = Math.abs(bird.vx) * 0.4;
    } else if (bird.x > MP_LANE_WIDTH - 22) {
      bird.x = MP_LANE_WIDTH - 22;
      bird.vx = -Math.abs(bird.vx) * 0.4;
    }

    // Bounce collision on clouds / planets
    if (bird.vy < 0) {
      const prevFeet = prevY - BIRD_RADIUS;
      const currFeet = bird.y - BIRD_RADIUS;
      for (const p of room.platforms) {
        if (p.broken) continue;
        const topY = p.y + p.h;
        const halfW = p.w * 0.5 + 14;
        if (Math.abs(bird.x - p.x) <= halfW && prevFeet >= topY - 14 && currFeet <= topY + 6) {
          bird.y = topY + BIRD_RADIUS;
          const isPlanet = p.kind === 'planet';
          const isSpring = p.hasSpring || p.kind === 'spring';
          const energyMult = room.energy < 15 ? 0.8 : room.energy < 30 ? 0.92 : 1;

          if (isSpring) {
            bird.vy = SPRING_BOUNCE_VY * energyMult;
            bird.squashX = 1.38;
            bird.squashY = 0.68;
            broadcast(room, {
              type: 'event',
              name: 'spring',
              x: bird.x,
              y: topY,
              isPlanet,
            });
          } else {
            bird.vy = BASE_BOUNCE_VY * energyMult;
            bird.squashX = 1.28;
            bird.squashY = 0.76;
            broadcast(room, {
              type: 'event',
              name: 'bounce',
              x: bird.x,
              y: topY,
              isPlanet,
            });
          }
          p.bounceAnim = 1;
          if (p.kind === 'fragile') {
            p.broken = true;
          }
          break;
        }
      }
    }
  }

  // ===== ROPE PHYSICS BETWEEN BIRD 0 AND BIRD 1 =====
  const b0 = room.birds[0];
  const b1 = room.birds[1];
  const dx = b1.x - b0.x;
  const dy = b1.y - b0.y;
  const dist = Math.hypot(dx, dy) || 0.001;
  const nx = dx / dist;
  const ny = dy / dist;

  if (dist > MP_ROPE_REST_LEN) {
    const stretch = dist - MP_ROPE_REST_LEN;
    const normStretch = Math.min(1.4, stretch / (MP_ROPE_MAX_LEN - MP_ROPE_REST_LEN));
    room.ropeTension = normStretch;

    // Gentle cooperative spring force
    const k = 9.5;
    const fx = nx * stretch * k * dt;
    const fy = ny * stretch * k * dt;
    b0.vx += fx;
    b0.vy += fy;
    b1.vx -= fx;
    b1.vy -= fy;

    // Hard rope length constraint so they are truly tied together!
    if (dist > MP_ROPE_MAX_LEN) {
      const excess = (dist - MP_ROPE_MAX_LEN) * 0.5;
      b0.x += nx * excess;
      b0.y += ny * excess;
      b1.x -= nx * excess;
      b1.y -= ny * excess;

      // Transfer vertical velocity along rope so rising bird pulls partner up & falling bird drags partner down!
      const relVy = b1.vy - b0.vy;
      const relVx = b1.vx - b0.vx;
      const relDot = relVx * nx + relVy * ny;
      if (relDot > 0) {
        const imp = relDot * 0.52;
        b0.vx += nx * imp;
        b0.vy += ny * imp;
        b1.vx -= nx * imp;
        b1.vy -= ny * imp;
        if (room.time - room.lastYankSound > 0.55 && imp > 140) {
          room.lastYankSound = room.time;
          broadcast(room, { type: 'event', name: 'ropeYank', x: (b0.x + b1.x) * 0.5, y: (b0.y + b1.y) * 0.5 });
        }
      }
    }
  } else {
    room.ropeTension = 0;
  }

  // Coin collection (shared score & coins!)
  for (const coin of room.coins) {
    if (coin.collected) continue;
    for (const bird of room.birds) {
      const cdx = bird.x - coin.x;
      const cdy = bird.y - coin.y;
      const cdist = Math.hypot(cdx, cdy);
      if (bird.superSpeed > 0 && cdist < 170) {
        coin.x += (cdx / Math.max(1, cdist)) * 520 * dt;
        coin.y += (cdy / Math.max(1, cdist)) * 520 * dt;
      }
      if (cdist < BIRD_RADIUS + 21) {
        coin.collected = true;
        room.pickupCombo = room.comboTimer > 0 ? Math.min(12, room.pickupCombo + 1) : 1;
        room.comboTimer = 2.2;
        const bonus = room.pickupCombo >= 3 ? Math.min(10, room.pickupCombo) : 0;
        room.runCoins += 1;
        room.score += 10 + bonus;
        broadcast(room, {
          type: 'event',
          name: 'coin',
          x: coin.x,
          y: coin.y,
          combo: room.pickupCombo,
          label: room.pickupCombo >= 3 ? `+${10 + bonus} x${room.pickupCombo}` : '+10',
        });
        break;
      }
    }
  }

  // Candy collection (shared energy + rainbow superpowers applied to BOTH birds!)
  for (const candy of room.candies) {
    if (candy.collected) continue;
    for (const bird of room.birds) {
      const cdx = bird.x - candy.x;
      const cdy = bird.y - candy.y;
      const cdist = Math.hypot(cdx, cdy);
      if (bird.superSpeed > 0 && cdist < 185) {
        candy.x += (cdx / Math.max(1, cdist)) * 520 * dt;
        candy.y += (cdy / Math.max(1, cdist)) * 520 * dt;
      }
      if (cdist < BIRD_RADIUS + 24) {
        candy.collected = true;
        room.pickupCombo = room.comboTimer > 0 ? Math.min(12, room.pickupCombo + 1) : 1;
        room.comboTimer = 2.4;
        const energyGain = candy.rainbow ? 48 : 26;
        room.energy = Math.min(100, room.energy + energyGain);
        room.score += candy.rainbow ? 45 : 20;

        if (candy.rainbow && candy.powerUp) {
          const meta = POWERUP_META[candy.powerUp];
          for (const b of room.birds) {
            if (candy.powerUp === 'shield') b.shield = meta.duration;
            else if (candy.powerUp === 'superJump') {
              b.superJump = meta.duration;
              b.vy = Math.max(b.vy, SUPER_JUMP_VY);
            } else {
              b.superSpeed = meta.duration;
            }
          }
          broadcast(room, {
            type: 'event',
            name: 'powerUp',
            x: candy.x,
            y: candy.y,
            label: `${meta.label}!`,
            color: meta.color,
          });
        } else {
          broadcast(room, {
            type: 'event',
            name: 'candy',
            x: candy.x,
            y: candy.y,
            combo: room.pickupCombo,
            label: `${CANDY_LABELS[candy.kind]} +${energyGain}%`,
          });
        }
        break;
      }
    }
  }

  // Hazards
  for (const h of room.hazards) {
    if (h.defeated) continue;
    if (h.telegraph > 0) h.telegraph = Math.max(0, h.telegraph - dt);
    h.x += h.vx * dt;
    if (h.kind === 'meteor') {
      if (h.x > MP_LANE_WIDTH + 60) h.x = -50;
      else if (h.x < -60) h.x = MP_LANE_WIDTH + 50;
    } else {
      if (h.x < h.minX) {
        h.x = h.minX;
        h.vx = Math.abs(h.vx);
        h.dir = 1;
      } else if (h.x > h.maxX) {
        h.x = h.maxX;
        h.vx = -Math.abs(h.vx);
        h.dir = -1;
      }
    }

    for (const bird of room.birds) {
      if (Math.hypot(bird.x - h.x, bird.y - h.y) < BIRD_RADIUS + h.r - 4) {
        if (bird.superSpeed > 0 || bird.shield > 0) {
          h.defeated = true;
          room.score += 35;
          broadcast(room, {
            type: 'event',
            name: 'shieldBreak',
            x: h.x,
            y: h.y,
            label: 'BLOQUEADO! +35',
          });
          if (bird.superSpeed <= 0) {
            bird.shield = Math.max(0, bird.shield - 3.5);
          }
        } else if (bird.hitFlash <= 0) {
          bird.hitFlash = 1;
          bird.vy = Math.min(bird.vy, -220);
          room.energy = Math.max(0, room.energy - 14);
          broadcast(room, {
            type: 'event',
            name: 'hitHazard',
            x: bird.x,
            y: bird.y,
            label: 'AI! -14%',
          });
        }
        break;
      }
    }
  }

  // Camera tracks the HIGHER bird gently so climbing always feels awesome
  const leadY = Math.max(b0.y, b1.y) * 0.68 + Math.min(b0.y, b1.y) * 0.32;
  const targetCamY = leadY - 300;
  if (targetCamY > room.cameraY) {
    room.cameraY += (targetCamY - room.cameraY) * Math.min(1, dt * 8);
  }

  const minOceanFloor = room.cameraY - 40;
  if (minOceanFloor > room.oceanY) {
    room.oceanY = minOceanFloor;
  }

  // Altitude & infinite level climb!
  const altitude = Math.max(0, (Math.max(b0.y, b1.y) - room.startY) / PIXELS_PER_METER);
  if (altitude > room.maxAltitude) {
    room.score += (altitude - room.maxAltitude) * 2.4;
    room.maxAltitude = altitude;
    const lvlAlt = room.maxAltitude - room.levelStartAltitude;
    if (lvlAlt >= cfg.altitudeGoal) {
      room.level += 1;
      room.levelStartAltitude = room.maxAltitude;
      const nextCfg = getLevelConfig(room.level);
      broadcast(room, {
        type: 'event',
        name: 'levelUp',
        x: MP_LANE_WIDTH * 0.5,
        y: room.cameraY + 340,
        level: room.level,
        zone: nextCfg.zoneLabel,
        levelName: nextCfg.name,
      });
    }
  }

  generateWorldUpTo(room, room.cameraY + 1500);
  const cleanupY = room.cameraY - 220;
  room.platforms = room.platforms.filter((p) => p.y > cleanupY && !p.broken);
  room.candies = room.candies.filter((c) => c.y > cleanupY && !c.collected);
  room.coins = room.coins.filter((c) => c.y > cleanupY && !c.collected);
  room.hazards = room.hazards.filter((h) => h.y > cleanupY && !h.defeated);

  // Mutual Fall Check: if EITHER bird falls into the ocean, the rope drags the other down too!
  if (b0.y < room.oceanY - 6 || b1.y < room.oceanY - 6) {
    room.fallenSlot = b0.y < room.oceanY - 6 ? 0 : 1;
    room.fallDragging = true;
    room.dragTimer = 0;
    const fallen = room.birds[room.fallenSlot];
    broadcast(room, {
      type: 'event',
      name: 'splash',
      x: fallen.x,
      y: room.oceanY + 6,
      label: 'A CORDA PUXOU!',
    });
  }
}

function removeFromRoom(ws: WebSocket): void {
  const meta = socketMeta.get(ws);
  if (!meta) return;
  socketMeta.delete(ws);

  const room = rooms.get(meta.roomCode);
  if (!room) return;
  room.players[meta.slot] = null;

  const remaining = room.players.filter(Boolean);
  if (remaining.length === 0) {
    rooms.delete(room.code);
    return;
  }

  // Promote remaining player if host left, or return to waiting lobby
  if (room.status === 'playing' || room.status === 'gameover') {
    room.status = 'waiting';
  } else {
    room.status = 'waiting';
  }
  broadcast(room, {
    type: 'lobby',
    roomCode: room.code,
    players: getPlayersInfo(room),
    status: room.status,
  });
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json());

  const LEADERBOARD_FILE = path.resolve(__dirname, 'data', 'leaderboard.json');
  interface ServerLeaderboardEntry {
    id: string;
    name: string;
    score: number;
    level: number;
    skinId: string;
    outfitId: string;
    mode: 'solo' | 'duo';
    updatedAt: number;
  }

  function cleanPlayerName(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw
      .replace(/[<>]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, 18);
  }

  function sortLeaderboard(entries: ServerLeaderboardEntry[]): ServerLeaderboardEntry[] {
    const bestByName = new Map<string, ServerLeaderboardEntry>();
    for (const item of entries) {
      const clean = cleanPlayerName(item.name);
      const score = Math.floor(Number(item.score));
      const level = Math.max(1, Math.floor(Number(item.level) || 1));
      if (!clean || !Number.isFinite(score) || score <= 0 || score > 1_000_000) continue;
      const key = clean.toLowerCase();
      const prev = bestByName.get(key);
      if (!prev || score > prev.score || (score === prev.score && level > prev.level)) {
        bestByName.set(key, {
          id: typeof item.id === 'string' && item.id ? item.id.slice(0, 48) : `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: clean,
          score,
          level: Math.min(9999, level),
          skinId: typeof item.skinId === 'string' ? item.skinId.slice(0, 24) : 'sky',
          outfitId: typeof item.outfitId === 'string' ? item.outfitId.slice(0, 24) : 'none',
          mode: item.mode === 'duo' ? 'duo' : 'solo',
          updatedAt: Number.isFinite(Number(item.updatedAt)) ? Number(item.updatedAt) : Date.now(),
        });
      }
    }
    return Array.from(bestByName.values())
      .sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score;
        if (b.level !== a.level) return b.level - a.level;
        return a.updatedAt - b.updatedAt;
      })
      .slice(0, 50);
  }

  function readLeaderboard(): ServerLeaderboardEntry[] {
    try {
      if (!fs.existsSync(LEADERBOARD_FILE)) return [];
      const raw = fs.readFileSync(LEADERBOARD_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? sortLeaderboard(parsed as ServerLeaderboardEntry[]) : [];
    } catch {
      return [];
    }
  }

  function writeLeaderboard(entries: ServerLeaderboardEntry[]): void {
    try {
      fs.mkdirSync(path.dirname(LEADERBOARD_FILE), { recursive: true });
      const tmpPath = `${LEADERBOARD_FILE}.tmp`;
      fs.writeFileSync(tmpPath, JSON.stringify(entries, null, 2), 'utf8');
      fs.renameSync(tmpPath, LEADERBOARD_FILE);
    } catch (err) {
      console.error('Failed to persist leaderboard:', err);
    }
  }

  // Ephemeral Wi-Fi TV Mirroring + Real Same-Network Discovery
  const MAX_TV_SESSIONS = 200;
  const MAX_TV_CONTROLLERS = 4;
  const TV_NET_SALT = crypto.randomBytes(16).toString('hex');

  interface TvSession {
    code: string;
    tvSocket: WebSocket | null;
    tvLabel: string;
    networkKey: string;
    controllers: Set<WebSocket>;
    hud: TvHudSyncPayload | null;
    updatedAt: number;
  }
  const tvSessions = new Map<string, TvSession>();
  const socketTvMembership = new WeakMap<WebSocket, { code: string; role: TvRole }>();
  const socketNetworkMeta = new WeakMap<WebSocket, { networkKey: string; label: string }>();

  function getNetworkKeyFromReq(req: http.IncomingMessage): string {
    const fwd = req.headers['x-forwarded-for'];
    const rawIp = Array.isArray(fwd)
      ? fwd[0]
      : typeof fwd === 'string'
        ? fwd.split(',')[0].trim()
        : req.socket?.remoteAddress || 'local';
    return crypto.createHash('sha256').update(`${TV_NET_SALT}:${rawIp}`).digest('hex').slice(0, 20);
  }

  function detectDeviceLabel(userAgent: unknown): string {
    const ua = typeof userAgent === 'string' ? userAgent.toLowerCase() : '';
    if (/(smart-tv|smarttv|tizen|web0s|webos|bravia|appletv|googletv|android tv|crkey|roku|viera|hisense)/i.test(ua)) {
      return 'Smart TV';
    }
    if (/android|iphone|ipad|ipod|mobile/i.test(ua)) {
      return 'Celular / Tablet';
    }
    if (/windows|macintosh|linux|cros/i.test(ua)) {
      return 'PC / TV (Navegador)';
    }
    return 'Tela TV';
  }

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true, activeRooms: rooms.size, activeTvs: tvSessions.size });
  });

  app.get('/api/tv/nearby', (req, res) => {
    const callerKey = getNetworkKeyFromReq(req);
    const devices: Array<{
      code: string;
      label: string;
      controllersCount: number;
      mode: string;
      score: number;
    }> = [];
    for (const s of tvSessions.values()) {
      if (
        s.tvSocket &&
        s.tvSocket.readyState === WebSocket.OPEN &&
        s.networkKey === callerKey
      ) {
        devices.push({
          code: s.code,
          label: s.tvLabel,
          controllersCount: s.controllers.size,
          mode: s.hud?.mode ?? 'TITLE',
          score: s.hud?.score ?? 0,
        });
        if (devices.length >= 12) break;
      }
    }
    res.json({ devices });
  });

  app.get('/api/leaderboard', (_req, res) => {
    const all = readLeaderboard();
    res.json({ entries: all.slice(0, 7) });
  });

  app.post('/api/leaderboard', (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const name = cleanPlayerName(body?.name);
    const score = Math.floor(Number(body?.score));
    const level = Math.max(1, Math.min(9999, Math.floor(Number(body?.level) || 1)));
    const skinId = typeof body?.skinId === 'string' ? body.skinId.slice(0, 24) : 'sky';
    const outfitId = typeof body?.outfitId === 'string' ? body.outfitId.slice(0, 24) : 'none';
    const mode: 'solo' | 'duo' = body?.mode === 'duo' ? 'duo' : 'solo';

    if (!name) {
      res.status(400).json({ error: 'Digite um nome válido (até 18 letras).' });
      return;
    }
    if (!Number.isFinite(score) || score <= 0 || score > 1_000_000) {
      res.status(400).json({ error: 'Pontuação inválida.' });
      return;
    }

    const existing = readLeaderboard();
    const nextEntry: ServerLeaderboardEntry = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      name,
      score,
      level,
      skinId,
      outfitId,
      mode,
      updatedAt: Date.now(),
    };
    const merged = sortLeaderboard([...existing, nextEntry]);
    writeLeaderboard(merged);

    const top7 = merged.slice(0, 7);
    const rankIdx = top7.findIndex((e) => e.name.toLowerCase() === name.toLowerCase());
    res.json({ entries: top7, rank: rankIdx >= 0 ? rankIdx + 1 : null });
  });

  const CHAT_FILE = path.resolve(__dirname, 'data', 'chat.json');
  const CHAT_HISTORY_LIMIT = 80;
  const chatChannels = new Map<string, Set<WebSocket>>();
  const chatHistory = new Map<string, ChatMessage[]>();
  const socketChatChannels = new WeakMap<WebSocket, Set<string>>();
  const socketLastChatAt = new WeakMap<WebSocket, number>();
  let chatMsgSeq = 1;

  function sanitizeChatChannel(raw: unknown): string {
    if (typeof raw !== 'string') return CHAT_GLOBAL_CHANNEL;
    const trimmed = raw.trim();
    if (trimmed === CHAT_GLOBAL_CHANNEL) return CHAT_GLOBAL_CHANNEL;
    if (trimmed.startsWith('mp:')) {
      const code = normalizeRoomCode(trimmed.slice(3));
      if (code.length >= 3) return `mp:${code}`;
    }
    return CHAT_GLOBAL_CHANNEL;
  }

  function sanitizeChatText(raw: unknown): string {
    if (typeof raw !== 'string') return '';
    return raw
      .replace(/[<>]/g, '')
      .replace(/[\x00-\x08\x0B\x0C\x0E-\x1F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, CHAT_MAX_TEXT_LEN);
  }

  function sanitizeChatName(raw: unknown): string {
    if (typeof raw !== 'string') return 'Jogador';
    const clean = raw
      .replace(/[<>]/g, '')
      .replace(/[\x00-\x1F]/g, '')
      .replace(/\s+/g, ' ')
      .trim()
      .slice(0, CHAT_MAX_NAME_LEN);
    return clean || 'Jogador';
  }

  function loadGlobalChatHistory(): ChatMessage[] {
    try {
      if (!fs.existsSync(CHAT_FILE)) return [];
      const raw = fs.readFileSync(CHAT_FILE, 'utf8');
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed
        .filter((m): m is ChatMessage => Boolean(m && typeof m.id === 'string' && typeof m.text === 'string'))
        .slice(-CHAT_HISTORY_LIMIT);
    } catch {
      return [];
    }
  }

  function saveGlobalChatHistory(messages: ChatMessage[]): void {
    try {
      fs.mkdirSync(path.dirname(CHAT_FILE), { recursive: true });
      const tmp = `${CHAT_FILE}.tmp`;
      fs.writeFileSync(tmp, JSON.stringify(messages.slice(-CHAT_HISTORY_LIMIT), null, 2), 'utf8');
      fs.renameSync(tmp, CHAT_FILE);
    } catch (err) {
      console.error('Failed to persist chat history:', err);
    }
  }

  chatHistory.set(CHAT_GLOBAL_CHANNEL, loadGlobalChatHistory());

  function sendChatJson(ws: WebSocket, msg: ChatServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  function broadcastChat(channel: string, msg: ChatServerMessage): void {
    const subs = chatChannels.get(channel);
    if (!subs) return;
    const raw = JSON.stringify(msg);
    for (const client of subs) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(raw);
      }
    }
  }

  function joinChatChannel(ws: WebSocket, channel: string): void {
    let subs = chatChannels.get(channel);
    if (!subs) {
      subs = new Set();
      chatChannels.set(channel, subs);
    }
    subs.add(ws);

    let mine = socketChatChannels.get(ws);
    if (!mine) {
      mine = new Set();
      socketChatChannels.set(ws, mine);
    }
    mine.add(channel);

    sendChatJson(ws, {
      type: 'chat:history',
      channel,
      messages: (chatHistory.get(channel) ?? []).slice(-CHAT_HISTORY_LIMIT),
      online: subs.size,
    });
    broadcastChat(channel, {
      type: 'chat:presence',
      channel,
      online: subs.size,
    });
  }

  function leaveChatChannel(ws: WebSocket, channel: string): void {
    const subs = chatChannels.get(channel);
    if (subs) {
      subs.delete(ws);
      if (subs.size === 0) {
        chatChannels.delete(channel);
        if (channel !== CHAT_GLOBAL_CHANNEL && !rooms.has(channel.slice(3))) {
          chatHistory.delete(channel);
        }
      } else {
        broadcastChat(channel, {
          type: 'chat:presence',
          channel,
          online: subs.size,
        });
      }
    }
    socketChatChannels.get(ws)?.delete(channel);
  }

  function leaveAllChatChannels(ws: WebSocket): void {
    const mine = socketChatChannels.get(ws);
    if (!mine) return;
    for (const ch of Array.from(mine)) {
      leaveChatChannel(ws, ch);
    }
  }

  // WebRTC voice call signaling rooms (relays SDP/ICE only to peers in the same channel)
  interface VoiceMember {
    ws: WebSocket;
    info: VoicePeerInfo;
  }
  const voiceRooms = new Map<string, Map<string, VoiceMember>>();
  const socketVoiceMembership = new WeakMap<WebSocket, { channel: string; peerId: string }>();

  function sendVoiceJson(ws: WebSocket, msg: VoiceServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  function broadcastVoice(channel: string, msg: VoiceServerMessage, excludePeerId?: string): void {
    const members = voiceRooms.get(channel);
    if (!members) return;
    const raw = JSON.stringify(msg);
    for (const [peerId, member] of members.entries()) {
      if (excludePeerId && peerId === excludePeerId) continue;
      if (member.ws.readyState === WebSocket.OPEN) {
        member.ws.send(raw);
      }
    }
  }

  function leaveVoiceRoom(ws: WebSocket): void {
    const membership = socketVoiceMembership.get(ws);
    if (!membership) return;
    socketVoiceMembership.delete(ws);

    const members = voiceRooms.get(membership.channel);
    if (!members) return;
    const existing = members.get(membership.peerId);
    if (existing && existing.ws === ws) {
      members.delete(membership.peerId);
      broadcastVoice(membership.channel, {
        type: 'voice:peer-left',
        channel: membership.channel,
        peerId: membership.peerId,
      });
      if (members.size === 0) {
        voiceRooms.delete(membership.channel);
      }
    }
  }

  function sendTvJson(ws: WebSocket, msg: TvServerMessage): void {
    if (ws.readyState === WebSocket.OPEN) {
      ws.send(JSON.stringify(msg));
    }
  }

  function broadcastTvState(session: TvSession): void {
    const payload: TvServerMessage = {
      type: 'tv:state',
      session: {
        code: session.code,
        tvConnected: Boolean(session.tvSocket && session.tvSocket.readyState === WebSocket.OPEN),
        controllersCount: session.controllers.size,
        hud: session.hud,
      },
    };
    if (session.tvSocket) sendTvJson(session.tvSocket, payload);
    for (const c of session.controllers) {
      sendTvJson(c, payload);
    }
  }

  function leaveTvSession(ws: WebSocket): void {
    const member = socketTvMembership.get(ws);
    if (!member) return;
    socketTvMembership.delete(ws);

    const session = tvSessions.get(member.code);
    if (!session) return;
    if (member.role === 'tv' && session.tvSocket === ws) {
      session.tvSocket = null;
    } else {
      session.controllers.delete(ws);
    }
    session.updatedAt = Date.now();
    if (!session.tvSocket && session.controllers.size === 0) {
      tvSessions.delete(member.code);
    } else {
      broadcastTvState(session);
    }
  }

  function getOrCreateTvSession(rawCode?: string, networkKey = '', tvLabel = 'Tela TV'): TvSession | null {
    const normalized = rawCode ? normalizeTvCode(rawCode) : '';
    const code = normalized.length >= 3 ? normalized : generateTvCode();
    const existing = tvSessions.get(code);
    if (existing) {
      existing.updatedAt = Date.now();
      if (networkKey) existing.networkKey = networkKey;
      if (tvLabel) existing.tvLabel = tvLabel;
      return existing;
    }
    if (tvSessions.size >= MAX_TV_SESSIONS) {
      const oldestKey = tvSessions.keys().next().value;
      if (oldestKey) tvSessions.delete(oldestKey);
    }
    const created: TvSession = {
      code,
      tvSocket: null,
      tvLabel,
      networkKey,
      controllers: new Set(),
      hud: null,
      updatedAt: Date.now(),
    };
    tvSessions.set(code, created);
    return created;
  }

  const server = http.createServer(app);
  const wss = new WebSocketServer({ noServer: true });

  server.on('upgrade', (req, socket, head) => {
    const pathname = (req.url || '').split('?')[0];
    if (pathname === '/ws') {
      wss.handleUpgrade(req, socket, head, (ws) => {
        wss.emit('connection', ws, req);
      });
    }
  });

  wss.on('connection', (ws: WebSocket, req: http.IncomingMessage) => {
    const netMeta = {
      networkKey: getNetworkKeyFromReq(req),
      label: detectDeviceLabel(req.headers['user-agent']),
    };
    socketNetworkMeta.set(ws, netMeta);

    ws.on('message', (data) => {
      let msg: MpClientMessage | ChatClientMessage | VoiceClientMessage | TvClientMessage;
      try {
        msg = JSON.parse(String(data)) as MpClientMessage | ChatClientMessage | VoiceClientMessage | TvClientMessage;
      } catch {
        return;
      }

      if (msg.type === 'tv:create' || msg.type === 'tv:join-tv') {
        leaveTvSession(ws);
        const meta = socketNetworkMeta.get(ws) ?? { networkKey: '', label: 'Tela TV' };
        const session = getOrCreateTvSession(msg.code, meta.networkKey, meta.label);
        if (!session) {
          sendTvJson(ws, { type: 'tv:error', message: 'Não foi possível criar a sessão da TV.' });
          return;
        }
        session.tvSocket = ws;
        session.networkKey = meta.networkKey;
        session.tvLabel = meta.label;
        session.updatedAt = Date.now();
        socketTvMembership.set(ws, { code: session.code, role: 'tv' });
        broadcastTvState(session);
        return;
      }
      if (msg.type === 'tv:join-controller') {
        leaveTvSession(ws);
        const code = normalizeTvCode(msg.code);
        if (code.length < 3) {
          sendTvJson(ws, { type: 'tv:error', message: 'Digite um código de TV válido.' });
          return;
        }
        const session = getOrCreateTvSession(code);
        if (!session) {
          sendTvJson(ws, { type: 'tv:error', message: 'Limite de sessões atingido.' });
          return;
        }
        if (session.controllers.size >= MAX_TV_CONTROLLERS) {
          sendTvJson(ws, { type: 'tv:error', message: 'Esta TV já atingiu o limite de 4 celulares conectados.' });
          return;
        }
        session.controllers.add(ws);
        session.updatedAt = Date.now();
        socketTvMembership.set(ws, { code: session.code, role: 'controller' });
        broadcastTvState(session);
        return;
      }
      if (msg.type === 'tv:command') {
        const member = socketTvMembership.get(ws);
        if (!member || member.role !== 'controller') return;
        const session = tvSessions.get(member.code);
        if (!session) return;
        const safeCmd = sanitizeTvCommand(msg.command);
        if (!safeCmd) return;
        session.updatedAt = Date.now();
        if (session.tvSocket && session.tvSocket.readyState === WebSocket.OPEN) {
          sendTvJson(session.tvSocket, {
            type: 'tv:command',
            code: session.code,
            command: safeCmd,
          });
        }
        return;
      }
      if (msg.type === 'tv:sync-hud') {
        const member = socketTvMembership.get(ws);
        if (!member || member.role !== 'tv') return;
        const session = tvSessions.get(member.code);
        if (!session) return;
        const safeHud = sanitizeTvHud(msg.hud);
        if (!safeHud) return;
        session.hud = safeHud;
        session.updatedAt = Date.now();
        for (const c of session.controllers) {
          sendTvJson(c, { type: 'tv:hud', code: session.code, hud: safeHud });
        }
        return;
      }
      if (msg.type === 'tv:leave') {
        leaveTvSession(ws);
        return;
      }

      if (msg.type === 'voice:join') {
        leaveVoiceRoom(ws);
        const channel = sanitizeChatChannel(msg.channel);
        const peerId = typeof msg.peerId === 'string' ? msg.peerId.slice(0, 40) : '';
        if (!peerId) return;
        const info: VoicePeerInfo = {
          peerId,
          name: sanitizeChatName(msg.name),
          skinId: typeof msg.skinId === 'string' ? msg.skinId.slice(0, 24) : 'sky',
          outfitId: typeof msg.outfitId === 'string' ? msg.outfitId.slice(0, 24) : 'none',
          muted: Boolean(msg.muted),
        };
        let members = voiceRooms.get(channel);
        if (!members) {
          members = new Map();
          voiceRooms.set(channel, members);
        }
        const existingPeers = Array.from(members.values())
          .filter((m) => m.info.peerId !== peerId)
          .map((m) => m.info);

        members.set(peerId, { ws, info });
        socketVoiceMembership.set(ws, { channel, peerId });

        sendVoiceJson(ws, {
          type: 'voice:peers',
          channel,
          peers: existingPeers,
        });
        broadcastVoice(
          channel,
          { type: 'voice:peer-joined', channel, peer: info },
          peerId
        );
        return;
      }
      if (msg.type === 'voice:leave') {
        leaveVoiceRoom(ws);
        return;
      }
      if (msg.type === 'voice:mute') {
        const membership = socketVoiceMembership.get(ws);
        if (!membership) return;
        const members = voiceRooms.get(membership.channel);
        const member = members?.get(membership.peerId);
        if (!member) return;
        member.info = { ...member.info, muted: Boolean(msg.muted) };
        broadcastVoice(
          membership.channel,
          {
            type: 'voice:peer-muted',
            channel: membership.channel,
            peerId: membership.peerId,
            muted: member.info.muted,
          },
          membership.peerId
        );
        return;
      }
      if (msg.type === 'voice:signal') {
        const membership = socketVoiceMembership.get(ws);
        if (!membership) return;
        const members = voiceRooms.get(membership.channel);
        const target = members?.get(msg.toPeerId);
        if (target && target.ws.readyState === WebSocket.OPEN) {
          sendVoiceJson(target.ws, {
            type: 'voice:signal',
            channel: membership.channel,
            fromPeerId: membership.peerId,
            data: msg.data,
          });
        }
        return;
      }

      if (msg.type === 'chat:join') {
        const channel = sanitizeChatChannel(msg.channel);
        joinChatChannel(ws, channel);
        return;
      }
      if (msg.type === 'chat:leave') {
        const channel = sanitizeChatChannel(msg.channel);
        leaveChatChannel(ws, channel);
        return;
      }
      if (msg.type === 'chat:send') {
        const channel = sanitizeChatChannel(msg.channel);
        const now = Date.now();
        const lastAt = socketLastChatAt.get(ws) ?? 0;
        if (now - lastAt < 550) {
          sendChatJson(ws, {
            type: 'chat:error',
            channel,
            message: 'Calma! Aguarde um instante antes de enviar outra mensagem.',
          });
          return;
        }
        const text = sanitizeChatText(msg.text);
        if (!text) return;
        socketLastChatAt.set(ws, now);

        const chatMsg: ChatMessage = {
          id: `${now}-${chatMsgSeq++}`,
          channel,
          senderId: typeof msg.senderId === 'string' ? msg.senderId.slice(0, 40) : 'anon',
          senderName: sanitizeChatName(msg.senderName),
          skinId: typeof msg.skinId === 'string' ? msg.skinId.slice(0, 24) : 'sky',
          outfitId: typeof msg.outfitId === 'string' ? msg.outfitId.slice(0, 24) : 'none',
          text,
          timestamp: now,
        };

        const list = chatHistory.get(channel) ?? [];
        list.push(chatMsg);
        if (list.length > CHAT_HISTORY_LIMIT) {
          list.splice(0, list.length - CHAT_HISTORY_LIMIT);
        }
        chatHistory.set(channel, list);
        if (channel === CHAT_GLOBAL_CHANNEL) {
          saveGlobalChatHistory(list);
        }

        if (!chatChannels.get(channel)?.has(ws)) {
          joinChatChannel(ws, channel);
        }
        broadcastChat(channel, {
          type: 'chat:message',
          channel,
          message: chatMsg,
        });
        return;
      }

      if (msg.type === 'create') {
        removeFromRoom(ws);
        let code = msg.roomCode ? normalizeRoomCode(msg.roomCode) : '';
        if (code && code.length < 3) {
          sendJson(ws, { type: 'error', message: 'O código precisa ter pelo menos 3 letras ou números.' });
          return;
        }
        if (code && rooms.has(code)) {
          sendJson(ws, { type: 'error', message: `O código ${code} já está em uso. Escolha outro ou clique em Entrar.` });
          return;
        }
        if (!code) {
          do {
            code = randomRoomCode();
          } while (rooms.has(code));
        }
        const room = createRoom(code);
        const conn: PlayerConn = {
          slot: 0,
          ws,
          skinId: msg.skinId || 'sky',
          outfitId: msg.outfitId || 'none',
          move: 0,
          targetX: null,
          flapBuffer: 0,
          flapCooldown: 0,
        };
        room.players[0] = conn;
        room.birds[0].skinId = conn.skinId;
        room.birds[0].outfitId = conn.outfitId;
        rooms.set(code, room);
        socketMeta.set(ws, { roomCode: code, slot: 0 });
        sendJson(ws, {
          type: 'joined',
          roomCode: code,
          slot: 0,
          players: getPlayersInfo(room),
          status: room.status,
        });
      } else if (msg.type === 'join') {
        removeFromRoom(ws);
        const code = normalizeRoomCode(msg.roomCode);
        const room = rooms.get(code);
        if (!room) {
          sendJson(ws, { type: 'error', message: `Sala "${code}" não encontrada. Confira o código!` });
          return;
        }
        const emptySlot: 0 | 1 | -1 = room.players[0] === null ? 0 : room.players[1] === null ? 1 : -1;
        if (emptySlot === -1) {
          sendJson(ws, { type: 'error', message: `A sala ${code} já está cheia (2/2 pássaros).` });
          return;
        }
        const conn: PlayerConn = {
          slot: emptySlot,
          ws,
          skinId: msg.skinId || (emptySlot === 0 ? 'sky' : 'red'),
          outfitId: msg.outfitId || 'none',
          move: 0,
          targetX: null,
          flapBuffer: 0,
          flapCooldown: 0,
        };
        room.players[emptySlot] = conn;
        room.birds[emptySlot].skinId = conn.skinId;
        room.birds[emptySlot].outfitId = conn.outfitId;
        socketMeta.set(ws, { roomCode: code, slot: emptySlot });

        room.status = room.players[0] && room.players[1] ? 'ready' : 'waiting';
        sendJson(ws, {
          type: 'joined',
          roomCode: code,
          slot: emptySlot,
          players: getPlayersInfo(room),
          status: room.status,
        });
        broadcast(room, {
          type: 'lobby',
          roomCode: code,
          players: getPlayersInfo(room),
          status: room.status,
        });
      } else if (msg.type === 'profile') {
        const meta = socketMeta.get(ws);
        if (!meta) return;
        const room = rooms.get(meta.roomCode);
        if (!room) return;
        const p = room.players[meta.slot];
        if (!p) return;
        p.skinId = msg.skinId;
        p.outfitId = msg.outfitId;
        room.birds[meta.slot].skinId = msg.skinId;
        room.birds[meta.slot].outfitId = msg.outfitId;
        broadcast(room, {
          type: 'lobby',
          roomCode: room.code,
          players: getPlayersInfo(room),
          status: room.status,
        });
      } else if (msg.type === 'start') {
        const meta = socketMeta.get(ws);
        if (!meta) return;
        const room = rooms.get(meta.roomCode);
        if (!room) return;
        if (!room.players[0] || !room.players[1]) {
          sendJson(ws, { type: 'error', message: 'Aguardando o 2º pássaro entrar na sala!' });
          return;
        }
        resetRoomForMatch(room);
        broadcast(room, {
          type: 'lobby',
          roomCode: room.code,
          players: getPlayersInfo(room),
          status: room.status,
        });
      } else if (msg.type === 'input') {
        const meta = socketMeta.get(ws);
        if (!meta) return;
        const room = rooms.get(meta.roomCode);
        if (!room) return;
        const p = room.players[meta.slot];
        if (!p) return;
        p.move = Math.max(-1, Math.min(1, Number(msg.move) || 0));
        p.targetX = typeof msg.targetX === 'number' && Number.isFinite(msg.targetX) ? msg.targetX : null;
        if (msg.flap) {
          p.flapBuffer = 0.16;
        }
      } else if (msg.type === 'leave') {
        removeFromRoom(ws);
      }
    });

    ws.on('close', () => {
      leaveTvSession(ws);
      leaveVoiceRoom(ws);
      leaveAllChatChannels(ws);
      removeFromRoom(ws);
    });
  });

  // Authoritative 30Hz physics loop + 20Hz snapshot broadcasts
  const STEP_DT = 1 / 30;
  setInterval(() => {
    const now = Date.now();
    for (const room of rooms.values()) {
      if (room.status === 'playing') {
        stepRoom(room, STEP_DT);
        if (now - room.lastBroadcast >= 45) {
          room.lastBroadcast = now;
          sendSnapshot(room);
        }
      }
    }
  }, Math.round(STEP_DT * 1000));

  // Vite middleware in dev, static dist in production
  if (process.env.NODE_ENV === 'production') {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(
      express.static(distPath, {
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
            res.setHeader('Cache-Control', 'no-cache');
          } else if (path.basename(filePath) === 'sw.js') {
            res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
            res.setHeader('Service-Worker-Allowed', '/');
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: false,
        watch: null,
        ws: {
          server,
          path: '/__vite_hmr',
        },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  server.listen(PORT, '0.0.0.0', () => {
    console.log(`Céu dos Doces server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
