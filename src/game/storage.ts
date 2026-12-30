import { GameSettings, SaveData } from './types';

const STORAGE_KEY = 'ceu-dos-doces-save-v1';

export const DEFAULT_SETTINGS: GameSettings = {
  graphics: 'high',
  brightness: 1.0,
  fpsLimit: 60,
  showFps: false,
  musicEnabled: true,
  sfxEnabled: true,
};

export function createDefaultSave(): SaveData {
  return {
    coins: 0,
    highScore: 0,
    highestLevel: 1,
    unlockedBirds: ['sky'],
    equippedBird: 'sky',
    unlockedOutfits: ['none'],
    equippedOutfit: 'none',
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function loadSaveData(): SaveData {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return createDefaultSave();
    const parsed = JSON.parse(raw) as Partial<SaveData>;
    const defaults = createDefaultSave();
    return {
      coins: typeof parsed.coins === 'number' && Number.isFinite(parsed.coins) ? Math.max(0, Math.floor(parsed.coins)) : 0,
      highScore: typeof parsed.highScore === 'number' && Number.isFinite(parsed.highScore) ? Math.max(0, Math.floor(parsed.highScore)) : 0,
      highestLevel: typeof parsed.highestLevel === 'number' && Number.isFinite(parsed.highestLevel) ? Math.max(1, Math.floor(parsed.highestLevel)) : 1,
      unlockedBirds: Array.isArray(parsed.unlockedBirds) && parsed.unlockedBirds.length > 0
        ? Array.from(new Set(['sky', ...parsed.unlockedBirds]))
        : ['sky'],
      equippedBird: typeof parsed.equippedBird === 'string' ? parsed.equippedBird : 'sky',
      unlockedOutfits: Array.isArray(parsed.unlockedOutfits) && parsed.unlockedOutfits.length > 0
        ? Array.from(new Set(['none', ...parsed.unlockedOutfits]))
        : ['none'],
      equippedOutfit: typeof parsed.equippedOutfit === 'string' ? parsed.equippedOutfit : 'none',
      settings: {
        graphics:
          parsed.settings?.graphics === 'low' ||
          parsed.settings?.graphics === 'medium' ||
          parsed.settings?.graphics === 'high'
            ? parsed.settings.graphics
            : defaults.settings.graphics,
        brightness:
          typeof parsed.settings?.brightness === 'number'
            ? Math.min(1.25, Math.max(0.65, parsed.settings.brightness))
            : defaults.settings.brightness,
        fpsLimit:
          parsed.settings?.fpsLimit === 30 ||
          parsed.settings?.fpsLimit === 60 ||
          parsed.settings?.fpsLimit === 0
            ? parsed.settings.fpsLimit
            : defaults.settings.fpsLimit,
        showFps: Boolean(parsed.settings?.showFps),
        musicEnabled: parsed.settings?.musicEnabled !== false,
        sfxEnabled: parsed.settings?.sfxEnabled !== false,
      },
    };
  } catch {
    return createDefaultSave();
  }
}

export function persistSaveData(data: SaveData): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota / privacy mode errors
  }
}
