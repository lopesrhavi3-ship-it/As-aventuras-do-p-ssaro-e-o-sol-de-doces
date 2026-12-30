export type TvRole = 'tv' | 'controller';

export type TvCommandAction =
  | 'move'
  | 'flap'
  | 'play'
  | 'pause'
  | 'resume'
  | 'restart'
  | 'menu'
  | 'wardrobe'
  | 'options';

export interface TvCommandPayload {
  action: TvCommandAction;
  moveX?: number;
  moveY?: number;
  source?: string;
}

export interface TvHudSyncPayload {
  mode: string;
  score: number;
  highScore: number;
  level: number;
  levelName: string;
  energy: number;
  coins: number;
  bonusActive: boolean;
  monstersLeft: number;
  monstersTotal: number;
  equippedBird: string;
  equippedOutfit: string;
  newRecord?: boolean;
}

export interface TvSessionInfo {
  code: string;
  tvConnected: boolean;
  controllersCount: number;
  hud: TvHudSyncPayload | null;
}

export interface NearbyTvDevice {
  code: string;
  label: string;
  controllersCount: number;
  mode: string;
  score: number;
}

export type TvClientMessage =
  | { type: 'tv:create'; code?: string }
  | { type: 'tv:join-tv'; code: string }
  | { type: 'tv:join-controller'; code: string; name?: string }
  | { type: 'tv:command'; code: string; command: TvCommandPayload }
  | { type: 'tv:sync-hud'; code: string; hud: TvHudSyncPayload }
  | { type: 'tv:leave' };

export type TvServerMessage =
  | { type: 'tv:state'; session: TvSessionInfo }
  | { type: 'tv:command'; code: string; command: TvCommandPayload }
  | { type: 'tv:hud'; code: string; hud: TvHudSyncPayload }
  | { type: 'tv:error'; message: string };

const ALLOWED_ACTIONS = new Set<TvCommandAction>([
  'move',
  'flap',
  'play',
  'pause',
  'resume',
  'restart',
  'menu',
  'wardrobe',
  'options',
]);

export function normalizeTvCode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return raw
    .toUpperCase()
    .replace(/[^A-Z0-9]/g, '')
    .slice(0, 8);
}

export function generateTvCode(): string {
  const digits = '23456789';
  const letters = 'ABCDEFGHJKLMNPQRSTUVWXYZ';
  let out = 'TV';
  for (let i = 0; i < 2; i += 1) {
    out += letters[Math.floor(Math.random() * letters.length)];
  }
  for (let i = 0; i < 2; i += 1) {
    out += digits[Math.floor(Math.random() * digits.length)];
  }
  return out;
}

export function clampAxis(raw: unknown): number {
  const n = Number(raw);
  if (!Number.isFinite(n)) return 0;
  return Math.max(-1, Math.min(1, n));
}

export function sanitizeTvCommand(raw: unknown): TvCommandPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const action = obj.action;
  if (typeof action !== 'string' || !ALLOWED_ACTIONS.has(action as TvCommandAction)) {
    return null;
  }
  const cmd: TvCommandPayload = {
    action: action as TvCommandAction,
  };
  if (action === 'move') {
    cmd.moveX = clampAxis(obj.moveX);
    cmd.moveY = clampAxis(obj.moveY);
  }
  if (typeof obj.source === 'string') {
    cmd.source = obj.source.slice(0, 24);
  }
  return cmd;
}

export function sanitizeTvHud(raw: unknown): TvHudSyncPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const obj = raw as Record<string, unknown>;
  const safeNum = (val: unknown, min = 0, max = 9_999_999): number => {
    const n = Number(val);
    if (!Number.isFinite(n)) return min;
    return Math.max(min, Math.min(max, Math.round(n)));
  };
  const safeStr = (val: unknown, fallback: string, maxLen = 40): string =>
    typeof val === 'string' && val.trim() ? val.trim().slice(0, maxLen) : fallback;

  return {
    mode: safeStr(obj.mode, 'TITLE', 24),
    score: safeNum(obj.score),
    highScore: safeNum(obj.highScore),
    level: safeNum(obj.level, 1, 99999),
    levelName: safeStr(obj.levelName, 'Nuvens Doces', 48),
    energy: safeNum(obj.energy, 0, 100),
    coins: safeNum(obj.coins),
    bonusActive: Boolean(obj.bonusActive),
    monstersLeft: safeNum(obj.monstersLeft, 0, 500),
    monstersTotal: safeNum(obj.monstersTotal, 0, 500),
    equippedBird: safeStr(obj.equippedBird, 'sky', 28),
    equippedOutfit: safeStr(obj.equippedOutfit, 'none', 28),
    newRecord: Boolean(obj.newRecord),
  };
}
