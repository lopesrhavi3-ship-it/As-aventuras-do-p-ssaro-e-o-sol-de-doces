import { gameAudio } from './audio';
import {
  MP_LANE_WIDTH,
  MpClientMessage,
  MpPlayerInfo,
  MpRoomStatus,
  MpServerMessage,
  MpWorldSnapshot,
} from './mpTypes';
import {
  Scene3DRenderer,
  SceneBirdState,
  SceneParticleState,
} from './scene3d';
import { GameSettings, HudSnapshot, SaveData } from './types';

export interface MpLobbyState {
  connected: boolean;
  roomCode: string;
  slot: 0 | 1 | null;
  status: MpRoomStatus;
  players: MpPlayerInfo[];
  error: string | null;
}

interface MpParticle extends SceneParticleState {
  vx: number;
  vy: number;
}

export class MultiplayerClient {
  private ws: WebSocket | null = null;
  private container: HTMLElement;
  private scene3d: Scene3DRenderer;
  private domEl: HTMLCanvasElement;
  private save: SaveData;
  private onLobby: (state: MpLobbyState) => void;
  private onHud: (hud: HudSnapshot) => void;
  private onSave: (save: SaveData) => void;

  private lobby: MpLobbyState = {
    connected: false,
    roomCode: '',
    slot: null,
    status: 'waiting',
    players: [],
    error: null,
  };

  private snapshot: MpWorldSnapshot | null = null;
  private prevSnapshot: MpWorldSnapshot | null = null;
  private snapReceivedAt = 0;

  private width = 420;
  private height = 720;
  private laneWidth = MP_LANE_WIDTH;
  private laneOffsetX = 0;
  private scaleFactor = 1;

  private rafId = 0;
  private lastTs = 0;
  private time = 0;
  private levelBlend = 0;
  private shakeMag = 0;
  private lastSavedCoins = 0;
  private bannerCounter = 1;
  private levelUpBanner: HudSnapshot['levelUpBanner'] = null;
  private powerUpBanner: HudSnapshot['powerUpBanner'] = null;
  private bannerTimers = { level: 0, power: 0 };
  private hudTimer = 0;

  private particles: MpParticle[] = [];

  // Input state
  private keys = { left: false, right: false };
  private touchMove = 0;
  private pointerActive = false;
  private pointerTargetLaneX: number | null = null;
  private pointerStartY = 0;
  private lastTapTs = 0;
  private pendingFlap = false;
  private lastInputSend = 0;
  private running = false;

  constructor(
    container: HTMLElement,
    save: SaveData,
    onLobby: (state: MpLobbyState) => void,
    onHud: (hud: HudSnapshot) => void,
    onSave: (save: SaveData) => void
  ) {
    this.container = container;
    this.scene3d = new Scene3DRenderer(container);
    this.domEl = this.scene3d.getDomElement();
    this.save = save;
    this.onLobby = onLobby;
    this.onHud = onHud;
    this.onSave = onSave;
  }

  public connectAndSend(firstMsg?: MpClientMessage): void {
    gameAudio.unlock();
    this.lobby.error = null;
    this.onLobby({ ...this.lobby });

    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      if (firstMsg) this.send(firstMsg);
      return;
    }

    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }

    const proto = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
    const wsUrl = `${proto}//${window.location.host}/ws`;
    const ws = new WebSocket(wsUrl);
    this.ws = ws;

    ws.onopen = () => {
      this.lobby.connected = true;
      this.lobby.error = null;
      this.onLobby({ ...this.lobby });
      if (firstMsg) this.send(firstMsg);
    };

    ws.onmessage = (ev) => {
      let msg: MpServerMessage;
      try {
        msg = JSON.parse(String(ev.data)) as MpServerMessage;
      } catch {
        return;
      }
      this.handleMessage(msg);
    };

    ws.onerror = () => {
      this.lobby.error = 'Não foi possível conectar ao servidor multiplayer.';
      this.onLobby({ ...this.lobby });
    };

    ws.onclose = () => {
      this.lobby.connected = false;
      this.onLobby({ ...this.lobby });
    };
  }

  public createRoom(customCode?: string): void {
    this.connectAndSend({
      type: 'create',
      roomCode: customCode?.trim() || undefined,
      skinId: this.save.equippedBird,
      outfitId: this.save.equippedOutfit,
    });
  }

  public joinRoom(code: string): void {
    this.connectAndSend({
      type: 'join',
      roomCode: code.trim(),
      skinId: this.save.equippedBird,
      outfitId: this.save.equippedOutfit,
    });
  }

  public startMatch(): void {
    gameAudio.unlock();
    gameAudio.click();
    this.lastSavedCoins = 0;
    this.particles = [];
    this.levelUpBanner = null;
    this.powerUpBanner = null;
    this.hudTimer = 1;
    this.send({ type: 'start' });
  }

  public syncSave(save: SaveData): void {
    this.save = save;
    gameAudio.configure(save.settings.musicEnabled, save.settings.sfxEnabled);
    if (this.ws && this.ws.readyState === WebSocket.OPEN && this.lobby.roomCode) {
      this.send({
        type: 'profile',
        skinId: save.equippedBird,
        outfitId: save.equippedOutfit,
      });
    }
  }

  public updateSettings(settings: GameSettings): void {
    this.save = { ...this.save, settings };
    gameAudio.configure(settings.musicEnabled, settings.sfxEnabled);
    this.scene3d.resize(this.width, this.height, settings.graphics);
  }

  public setMoveInput(dir: -1 | 0 | 1): void {
    this.touchMove = dir;
  }

  public triggerFlap(): void {
    gameAudio.unlock();
    this.pendingFlap = true;
  }

  public startRenderLoop(): void {
    if (this.running) return;
    this.running = true;
    this.resize();
    this.bindEvents();
    this.lastTs = performance.now();
    const loop = (ts: number) => {
      if (!this.running) return;
      this.rafId = window.requestAnimationFrame(loop);
      this.tick(ts);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  public stop(): void {
    this.running = false;
    window.cancelAnimationFrame(this.rafId);
    this.unbindEvents();
    if (this.ws) {
      try {
        if (this.ws.readyState === WebSocket.OPEN) {
          this.ws.send(JSON.stringify({ type: 'leave' }));
        }
        this.ws.close();
      } catch {
        // Ignore close errors
      }
      this.ws = null;
    }
    this.snapshot = null;
    this.prevSnapshot = null;
    this.scene3d.dispose();
  }

  private send(msg: MpClientMessage): void {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(msg));
    }
  }

  private handleMessage(msg: MpServerMessage): void {
    if (msg.type === 'error') {
      this.lobby.error = msg.message;
      this.onLobby({ ...this.lobby });
      return;
    }
    if (msg.type === 'joined') {
      this.lobby = {
        ...this.lobby,
        connected: true,
        roomCode: msg.roomCode,
        slot: msg.slot,
        players: msg.players,
        status: msg.status,
        error: null,
      };
      this.onLobby({ ...this.lobby });
      return;
    }
    if (msg.type === 'lobby') {
      this.lobby = {
        ...this.lobby,
        roomCode: msg.roomCode,
        players: msg.players,
        status: msg.status,
        error: null,
      };
      if (msg.status === 'playing') {
        gameAudio.startMusic();
      }
      this.onLobby({ ...this.lobby });
      return;
    }
    if (msg.type === 'state') {
      this.prevSnapshot = this.snapshot;
      this.snapshot = msg.snapshot;
      this.snapReceivedAt = performance.now();

      if (msg.snapshot.runCoins > this.lastSavedCoins) {
        const diff = msg.snapshot.runCoins - this.lastSavedCoins;
        this.lastSavedCoins = msg.snapshot.runCoins;
        this.save = { ...this.save, coins: this.save.coins + diff };
        this.onSave(this.save);
      }

      if (msg.snapshot.status === 'gameover' && this.lobby.status !== 'gameover') {
        this.lobby = { ...this.lobby, status: 'gameover' };
        const finalScore = msg.snapshot.score;
        const nextSave: SaveData = {
          ...this.save,
          highScore: Math.max(this.save.highScore, finalScore),
          highestLevel: Math.max(this.save.highestLevel, msg.snapshot.level),
        };
        this.save = nextSave;
        this.hudTimer = 1;
        this.onSave(nextSave);
        this.onLobby({ ...this.lobby });
      }
      return;
    }
    if (msg.type === 'event') {
      this.handleEvent(msg);
    }
  }

  private handleEvent(msg: Extract<MpServerMessage, { type: 'event' }>): void {
    if (msg.name === 'bounce') {
      gameAudio.bounce(false, Boolean(msg.isPlanet));
      this.spawnCloudPuff(msg.x, msg.y, msg.isPlanet ? '#C4B5FD' : '#FFFFFF', 6);
    } else if (msg.name === 'spring') {
      gameAudio.bounce(true, Boolean(msg.isPlanet));
      this.shakeMag = Math.max(this.shakeMag, 4.5);
      this.spawnCloudPuff(msg.x, msg.y, '#6EE7B7', 11);
    } else if (msg.name === 'flap') {
      gameAudio.flap();
      this.spawnCloudPuff(msg.x, msg.y, '#E0F2FE', 4);
    } else if (msg.name === 'coin') {
      gameAudio.coin(msg.combo ?? 1);
      this.spawnSparkles(msg.x, msg.y, '#FACC15', 6);
    } else if (msg.name === 'candy') {
      gameAudio.candy(msg.combo ?? 1);
      this.spawnSparkles(msg.x, msg.y, '#F472B6', 8);
    } else if (msg.name === 'powerUp') {
      gameAudio.powerUp();
      this.shakeMag = Math.max(this.shakeMag, 5);
      this.spawnSparkles(msg.x, msg.y, msg.color || '#FACC15', 14);
      this.powerUpBanner = { label: msg.label || 'Superpoder', color: msg.color || '#FACC15', key: this.bannerCounter++ };
      this.bannerTimers.power = 2.0;
    } else if (msg.name === 'shieldBreak') {
      gameAudio.shieldBreak();
      this.shakeMag = Math.max(this.shakeMag, 7);
      this.spawnSparkles(msg.x, msg.y, '#7DD3FC', 12);
    } else if (msg.name === 'hitHazard') {
      gameAudio.hitHazard();
      this.shakeMag = Math.max(this.shakeMag, 9);
      this.spawnSparkles(msg.x, msg.y, '#FCA5A5', 10);
    } else if (msg.name === 'ropeYank') {
      gameAudio.flap();
      this.shakeMag = Math.max(this.shakeMag, 3.5);
    } else if (msg.name === 'levelUp') {
      gameAudio.levelUp();
      this.levelUpBanner = {
        level: msg.level ?? 1,
        name: msg.levelName ?? '',
        zone: msg.zone ?? '',
        key: this.bannerCounter++,
      };
      this.bannerTimers.level = 2.6;
      gameAudio.setMood((msg.level ?? 1) >= 11 ? 'space' : (msg.level ?? 1) >= 6 ? 'twilight' : 'sunny');
    } else if (msg.name === 'splash') {
      gameAudio.splash();
      this.shakeMag = 14;
      for (let i = 0; i < 24; i += 1) {
        const ang = Math.PI * 0.15 + Math.random() * Math.PI * 0.7;
        const speed = 220 + Math.random() * 380;
        this.particles.push({
          x: msg.x + (Math.random() - 0.5) * 28,
          y: msg.y,
          vx: Math.cos(ang) * speed * (Math.random() < 0.5 ? -1 : 1) * 0.55,
          vy: Math.sin(ang) * speed,
          size: 5 + Math.random() * 5,
          life: 0.7 + Math.random() * 0.5,
          maxLife: 1.2,
          color: i % 3 === 0 ? '#FFFFFF' : '#7DD3FC',
          shape: 'drop',
        });
      }
    }
  }

  private resize = (): void => {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(300, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(420, Math.round(rect.height || window.innerHeight));
    this.scaleFactor = Math.min(1.15, Math.max(0.72, this.width / MP_LANE_WIDTH));
    this.laneWidth = MP_LANE_WIDTH;
    this.laneOffsetX = (this.width - MP_LANE_WIDTH * this.scaleFactor) * 0.5;
    this.scene3d.resize(this.width, this.height, this.save.settings.graphics);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (this.snapshot?.status !== 'playing') return;
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', ' '].includes(e.key)) e.preventDefault();
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
    if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      this.pendingFlap = true;
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = false;
  };

  private handleBlur = (): void => {
    this.keys.left = false;
    this.keys.right = false;
    this.touchMove = 0;
    this.pointerActive = false;
    this.pointerTargetLaneX = null;
  };

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.snapshot?.status !== 'playing') return;
    gameAudio.unlock();
    this.pointerActive = true;
    const rect = this.domEl.getBoundingClientRect();
    this.pointerTargetLaneX = (e.clientX - rect.left - this.laneOffsetX) / this.scaleFactor;
    this.pointerStartY = e.clientY;
    const now = performance.now();
    if (now - this.lastTapTs < 260) {
      this.pendingFlap = true;
    }
    this.lastTapTs = now;
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.pointerActive) return;
    const rect = this.domEl.getBoundingClientRect();
    this.pointerTargetLaneX = (e.clientX - rect.left - this.laneOffsetX) / this.scaleFactor;
    if (this.pointerStartY - e.clientY > 44) {
      this.pendingFlap = true;
      this.pointerStartY = e.clientY;
    }
  };

  private handlePointerUp = (): void => {
    this.pointerActive = false;
    this.pointerTargetLaneX = null;
  };

  private bindEvents(): void {
    window.addEventListener('resize', this.resize);
    window.addEventListener('keydown', this.handleKeyDown, { passive: false });
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('blur', this.handleBlur);
    this.domEl.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    window.addEventListener('pointercancel', this.handlePointerUp);
  }

  private unbindEvents(): void {
    window.removeEventListener('resize', this.resize);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('blur', this.handleBlur);
    this.domEl.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    window.removeEventListener('pointercancel', this.handlePointerUp);
  }

  private tick(ts: number): void {
    const dt = Math.min(0.05, Math.max(0.001, (ts - this.lastTs) / 1000));
    this.lastTs = ts;
    this.time += dt;

    if (this.snapshot?.status === 'playing' && (ts - this.lastInputSend >= 45 || this.pendingFlap)) {
      this.lastInputSend = ts;
      let move = 0;
      if (this.keys.left) move -= 1;
      if (this.keys.right) move += 1;
      if (move === 0) move = this.touchMove;
      this.send({
        type: 'input',
        move,
        targetX: this.pointerActive ? this.pointerTargetLaneX : null,
        flap: this.pendingFlap,
      });
      this.pendingFlap = false;
    }

    if (this.bannerTimers.level > 0) {
      this.bannerTimers.level -= dt;
      if (this.bannerTimers.level <= 0) this.levelUpBanner = null;
    }
    if (this.bannerTimers.power > 0) {
      this.bannerTimers.power -= dt;
      if (this.bannerTimers.power <= 0) this.powerUpBanner = null;
    }

    this.shakeMag *= Math.pow(0.04, dt);
    this.updateParticles(dt);

    if (!this.snapshot) return;

    const snap = this.snapshot;
    this.levelBlend += (snap.level - 1 - this.levelBlend) * Math.min(1, dt * 1.4);

    const lerpT = Math.min(1, (ts - this.snapReceivedAt) / 50);
    const localSlot: 0 | 1 = this.lobby.slot ?? 0;
    const partnerSlot: 0 | 1 = localSlot === 0 ? 1 : 0;

    const buildBird = (slot: 0 | 1): SceneBirdState => {
      const curr = snap.birds[slot];
      const prev = this.prevSnapshot?.birds[slot] ?? curr;
      return {
        x: prev.x + (curr.x - prev.x) * lerpT,
        y: prev.y + (curr.y - prev.y) * lerpT,
        vx: curr.vx,
        vy: curr.vy,
        facing: curr.facing,
        squashX: curr.squashX,
        squashY: curr.squashY,
        wingPhase: curr.wingPhase,
        skinId: curr.skinId,
        outfitId: curr.outfitId,
        energy: snap.energy,
        shield: curr.shield,
        superJump: curr.superJump,
        superSpeed: curr.superSpeed,
        hitFlash: curr.hitFlash,
      };
    };

    const localBird = buildBird(localSlot);
    const partnerBird = buildBird(partnerSlot);

    const shakeX = this.shakeMag > 0.2 ? (Math.random() * 2 - 1) * this.shakeMag : 0;
    const shakeY = this.shakeMag > 0.2 ? (Math.random() * 2 - 1) * this.shakeMag : 0;

    this.scene3d.render({
      width: this.width,
      height: this.height,
      laneWidth: this.laneWidth,
      cameraY: snap.cameraY,
      oceanY: snap.oceanY,
      time: this.time,
      levelBlend: this.levelBlend,
      graphics: this.save.settings.graphics,
      brightness: this.save.settings.brightness,
      shakeX,
      shakeY,
      bird: localBird,
      partnerBird,
      ropeTension: snap.ropeTension,
      platforms: snap.platforms,
      candies: snap.candies.map((c) => ({ ...c, collected: false })),
      coins: snap.coins.map((c) => ({ ...c, collected: false })),
      stars: [],
      hazards: snap.hazards.map((h) => ({ ...h, defeated: false })),
      particles: this.particles,
      bonusPhase: 'none',
      bonusProgress: 0,
      monsters: [],
      shots: [],
      isTitleDemo: false,
    });

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08 || snap.status === 'gameover') {
      this.hudTimer = 0;
      this.onHud({
        mode: snap.status === 'gameover' ? 'GAME_OVER' : 'PLAYING',
        previousModeBeforeOverlay: 'PLAYING',
        score: snap.score,
        runCoins: snap.runCoins,
        totalCoins: this.save.coins,
        energy: snap.energy,
        level: snap.level,
        levelName: snap.levelName,
        levelZone: snap.levelZone,
        levelProgress: snap.levelProgress,
        altitude: snap.altitude,
        highScore: Math.max(this.save.highScore, snap.score),
        highestLevel: Math.max(this.save.highestLevel, snap.level),
        powerUps: {
          shield: localBird.shield,
          superJump: localBird.superJump,
          superSpeed: localBird.superSpeed,
        },
        fps: 60,
        endless: true,
        newRecord: snap.score > this.save.highScore,
        defeatReason: 'ocean',
        levelUpBanner: this.levelUpBanner,
        powerUpBanner: this.powerUpBanner,
        starsCollected: 0,
        starsGoal: 7,
        bonusStage: {
          active: false,
          phase: 'none',
          monstersLeft: 0,
          monstersTotal: 0,
          timer: 0,
          lives: 10,
          maxLives: 10,
          brokenStars: 0,
          mapsCollected: 0,
          robotsUnlocked: 0,
          isHiding: false,
          onVine: false,
          checkpointReached: 0,
          stageProgress: 0,
          stageLabel: '',
          puzzle: null,
        },
        achievementToast: null,
      });
    }
  }

  private spawnCloudPuff(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const ang = Math.PI + (Math.random() - 0.5) * Math.PI;
      const spd = 45 + Math.random() * 110;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 24,
        y: y + Math.random() * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.abs(Math.sin(ang)) * spd * 0.65,
        size: 5 + Math.random() * 5,
        life: 0.35 + Math.random() * 0.2,
        maxLife: 0.55,
        color,
        shape: 'circle',
      });
    }
  }

  private spawnSparkles(x: number, y: number, color: string, count: number): void {
    for (let i = 0; i < count; i += 1) {
      const ang = (Math.PI * 2 * i) / count;
      const spd = 80 + Math.random() * 150;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 5 + Math.random() * 4,
        life: 0.45 + Math.random() * 0.2,
        maxLife: 0.65,
        color,
        shape: i % 2 === 0 ? 'star' : 'circle',
      });
    }
  }

  private updateParticles(dt: number): void {
    for (let i = this.particles.length - 1; i >= 0; i -= 1) {
      const pt = this.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) {
        this.particles.splice(i, 1);
        continue;
      }
      pt.x += pt.vx * dt;
      pt.y += pt.vy * dt;
      if (pt.shape === 'drop') pt.vy -= 520 * dt;
    }
  }
}
