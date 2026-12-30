import type { CandyKind, PlanetVariant, PlatformKind, PowerUpType } from './types';

export type MpRoomStatus = 'waiting' | 'ready' | 'playing' | 'gameover';

export interface MpPlayerInfo {
  slot: 0 | 1;
  skinId: string;
  outfitId: string;
  connected: boolean;
}

export interface MpBirdState {
  slot: 0 | 1;
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number;
  squashX: number;
  squashY: number;
  wingPhase: number;
  skinId: string;
  outfitId: string;
  shield: number;
  superJump: number;
  superSpeed: number;
  hitFlash: number;
}

export interface MpPlatformState {
  id: number;
  x: number;
  y: number;
  w: number;
  h: number;
  kind: PlatformKind;
  planetVariant: PlanetVariant;
  broken: boolean;
  bounceAnim: number;
  hasSpring: boolean;
}

export interface MpCandyState {
  id: number;
  x: number;
  y: number;
  kind: CandyKind;
  rainbow: boolean;
  powerUp?: PowerUpType;
  phase: number;
}

export interface MpCoinState {
  id: number;
  x: number;
  y: number;
  phase: number;
}

export interface MpHazardState {
  id: number;
  x: number;
  y: number;
  r: number;
  kind: 'stormCloud' | 'grumpyBird' | 'meteor';
  dir: number;
  phase: number;
  telegraph: number;
}

export interface MpWorldSnapshot {
  roomCode: string;
  status: MpRoomStatus;
  laneWidth: number;
  time: number;
  cameraY: number;
  oceanY: number;
  score: number;
  runCoins: number;
  energy: number;
  level: number;
  levelName: string;
  levelZone: string;
  levelProgress: number;
  altitude: number;
  ropeTension: number; // 0 (slack) .. 1+ (stretched taut!)
  fallenSlot: 0 | 1 | null;
  birds: MpBirdState[];
  platforms: MpPlatformState[];
  candies: MpCandyState[];
  coins: MpCoinState[];
  hazards: MpHazardState[];
}

export type MpClientMessage =
  | { type: 'create'; roomCode?: string; skinId: string; outfitId: string }
  | { type: 'join'; roomCode: string; skinId: string; outfitId: string }
  | { type: 'profile'; skinId: string; outfitId: string }
  | { type: 'input'; move: number; targetX: number | null; flap: boolean }
  | { type: 'start' }
  | { type: 'leave' };

export type MpServerMessage =
  | { type: 'joined'; roomCode: string; slot: 0 | 1; players: MpPlayerInfo[]; status: MpRoomStatus }
  | { type: 'lobby'; roomCode: string; players: MpPlayerInfo[]; status: MpRoomStatus }
  | { type: 'state'; snapshot: MpWorldSnapshot }
  | {
      type: 'event';
      name:
        | 'bounce'
        | 'spring'
        | 'coin'
        | 'candy'
        | 'powerUp'
        | 'shieldBreak'
        | 'hitHazard'
        | 'levelUp'
        | 'splash'
        | 'flap'
        | 'ropeYank';
      x: number;
      y: number;
      label?: string;
      color?: string;
      level?: number;
      zone?: string;
      levelName?: string;
      combo?: number;
      isPlanet?: boolean;
    }
  | { type: 'error'; message: string };

export const MP_LANE_WIDTH = 440;
export const MP_ROPE_REST_LEN = 112;
export const MP_ROPE_MAX_LEN = 178;

export function normalizeRoomCode(raw: string): string {
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}
