export interface LeaderboardEntry {
  id: string;
  name: string;
  score: number;
  level: number;
  skinId: string;
  outfitId: string;
  mode: 'solo' | 'duo';
  updatedAt: number;
}

const STORAGE_KEY = 'ceu_dos_doces_leaderboard_v1';
const PLAYER_NAME_KEY = 'ceu_dos_doces_player_name_v1';
export const LEADERBOARD_SIZE = 7;

export function getSavedPlayerName(): string {
  try {
    return (localStorage.getItem(PLAYER_NAME_KEY) || '').slice(0, 18);
  } catch {
    return '';
  }
}

export function setSavedPlayerName(name: string): void {
  try {
    localStorage.setItem(PLAYER_NAME_KEY, name.trim().slice(0, 18));
  } catch {
    // Ignore storage errors
  }
}

function sanitizeName(raw: string): string {
  return raw
    .replace(/[<>]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, 18);
}

function sortAndTrim(entries: LeaderboardEntry[], limit = LEADERBOARD_SIZE): LeaderboardEntry[] {
  const bestByName = new Map<string, LeaderboardEntry>();
  for (const item of entries) {
    const clean = sanitizeName(item.name);
    if (!clean || !Number.isFinite(item.score) || item.score <= 0) continue;
    const key = clean.toLowerCase();
    const prev = bestByName.get(key);
    if (
      !prev ||
      item.score > prev.score ||
      (item.score === prev.score && item.level > prev.level)
    ) {
      bestByName.set(key, {
        ...item,
        name: clean,
        score: Math.floor(item.score),
        level: Math.max(1, Math.floor(item.level || 1)),
      });
    }
  }
  return Array.from(bestByName.values())
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (b.level !== a.level) return b.level - a.level;
      return a.updatedAt - b.updatedAt;
    })
    .slice(0, limit);
}

export function loadLocalLeaderboard(): LeaderboardEntry[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return sortAndTrim(parsed as LeaderboardEntry[], LEADERBOARD_SIZE);
  } catch {
    return [];
  }
}

export function saveLocalLeaderboard(entries: LeaderboardEntry[]): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(sortAndTrim(entries, 50)));
  } catch {
    // Ignore storage errors
  }
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  try {
    const res = await fetch('/api/leaderboard', { cache: 'no-store' });
    if (!res.ok) throw new Error('Falha ao buscar ranking');
    const data = (await res.json()) as { entries?: LeaderboardEntry[] };
    const entries = sortAndTrim(Array.isArray(data.entries) ? data.entries : [], LEADERBOARD_SIZE);
    saveLocalLeaderboard(entries);
    return entries;
  } catch {
    return loadLocalLeaderboard();
  }
}

export async function submitLeaderboardScore(payload: {
  name: string;
  score: number;
  level: number;
  skinId: string;
  outfitId: string;
  mode: 'solo' | 'duo';
}): Promise<{ entries: LeaderboardEntry[]; rank: number | null; savedOffline: boolean }> {
  const cleanName = sanitizeName(payload.name);
  if (!cleanName) {
    throw new Error('Digite seu nome para salvar o recorde.');
  }
  setSavedPlayerName(cleanName);

  const localEntry: LeaderboardEntry = {
    id: `local-${Date.now()}`,
    name: cleanName,
    score: Math.max(0, Math.floor(payload.score)),
    level: Math.max(1, Math.floor(payload.level)),
    skinId: payload.skinId || 'sky',
    outfitId: payload.outfitId || 'none',
    mode: payload.mode,
    updatedAt: Date.now(),
  };

  try {
    const res = await fetch('/api/leaderboard', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: cleanName,
        score: localEntry.score,
        level: localEntry.level,
        skinId: localEntry.skinId,
        outfitId: localEntry.outfitId,
        mode: localEntry.mode,
      }),
    });
    if (!res.ok) {
      const err = (await res.json().catch(() => ({}))) as { error?: string };
      throw new Error(err.error || 'Erro ao salvar recorde.');
    }
    const data = (await res.json()) as { entries?: LeaderboardEntry[]; rank?: number | null };
    const entries = sortAndTrim(Array.isArray(data.entries) ? data.entries : [], LEADERBOARD_SIZE);
    saveLocalLeaderboard(entries);
    return { entries, rank: data.rank ?? null, savedOffline: false };
  } catch {
    // Graceful offline cache when running installed PWA without server connection
    const merged = sortAndTrim([...loadLocalLeaderboard(), localEntry], LEADERBOARD_SIZE);
    saveLocalLeaderboard(merged);
    const idx = merged.findIndex((e) => e.name.toLowerCase() === cleanName.toLowerCase());
    return { entries: merged, rank: idx >= 0 ? idx + 1 : null, savedOffline: true };
  }
}
