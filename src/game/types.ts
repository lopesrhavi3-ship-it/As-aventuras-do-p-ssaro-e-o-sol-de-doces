export type GameMode =
  | 'TITLE'
  | 'PLAYING'
  | 'PAUSED'
  | 'WARDROBE'
  | 'OPTIONS'
  | 'GAME_OVER'
  | 'VICTORY';

export type GraphicsQuality = 'low' | 'medium' | 'high';
export type FpsLimit = 30 | 60 | 0; // 0 = ilimitado

export interface GameSettings {
  graphics: GraphicsQuality;
  brightness: number; // 0.65 to 1.25
  fpsLimit: FpsLimit;
  showFps: boolean;
  musicEnabled: boolean;
  sfxEnabled: boolean;
}

export interface SaveData {
  coins: number;
  highScore: number;
  highestLevel: number;
  unlockedBirds: string[];
  equippedBird: string;
  unlockedOutfits: string[];
  equippedOutfit: string;
  settings: GameSettings;
}

export type CandyKind = 'donut' | 'lollipop' | 'gumdrop' | 'worm';
export type PowerUpType = 'shield' | 'superJump' | 'superSpeed';

export type BirdPattern = 'none' | 'scales' | 'spots' | 'stripes' | 'stars';

export interface BirdSkin {
  id: string;
  name: string;
  cost: number;
  body: string;
  belly: string;
  wing: string;
  crest: string;
  beak: string;
  cheek: string;
  rainbow?: boolean;
  pattern?: BirdPattern;
  scaleColor?: string;
  description: string;
}

export type OutfitStyle =
  | 'none'
  | 'scarf'
  | 'bowtie'
  | 'cap'
  | 'aviator'
  | 'sunhat'
  | 'cape'
  | 'tiara'
  | 'crown'
  | 'helmet'
  | 'wizard'
  | 'ninja'
  | 'wings';

export interface OutfitItem {
  id: string;
  name: string;
  cost: number;
  slot: 'head' | 'eyes' | 'neck' | 'back' | 'full';
  accent: string;
  accent2?: string;
  style?: OutfitStyle;
  description: string;
}

export type PlatformKind = 'cloud' | 'spring' | 'moving' | 'fragile' | 'planet';

export type PlanetVariant =
  | 'earth'
  | 'mars'
  | 'saturn'
  | 'jupiter'
  | 'neptune'
  | 'venus'
  | 'moon'
  | 'nebula';

export type FeaturedSolarBody =
  | 'none'
  | 'sun'
  | 'mercury'
  | 'venus'
  | 'earth'
  | 'mars'
  | 'jupiter'
  | 'saturn'
  | 'uranus'
  | 'neptune'
  | 'pluto'
  | 'galaxy';

export interface LevelConfig {
  level: number;
  name: string;
  zoneLabel: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunOpacity: number;
  starsOpacity: number;
  nebulaOpacity: number;
  auroraOpacity: number;
  usePlanets: boolean;
  featuredBody: FeaturedSolarBody;
  altitudeGoal: number; // meters to clear this level
  gapMin: number;
  gapMax: number;
  movingChance: number;
  fragileChance: number;
  springChance: number;
  hazardChance: number;
  candyChance: number;
  rainbowCandyChance: number;
  coinChance: number;
  energyDrainPerSec: number;
  musicMood: 'sunny' | 'twilight' | 'space' | 'chase' | 'jungle' | 'ice' | 'swamp' | 'desert';
}

export interface ActivePowerUps {
  shield: number;
  superJump: number;
  superSpeed: number;
}

export type BonusStagePhase =
  | 'none'
  | 'diving'
  | 'splash'
  | 'gearing'
  | 'swimming'
  | 'victory'
  | 'starfishEscape'
  | 'dinoIsland'
  | 'snakeIsland'
  | 'celsiusCavern'
  | 'alaskaStage'
  | 'witchSwamp'
  | 'desertStage'
  | 'cloudAscent'
  | 'ascending'
  | 'drying';

export type SeaMonsterKind = 'angler' | 'octoblob' | 'puffer' | 'eel';

export interface RobotSafePuzzleState {
  active: boolean;
  safeId: number;
  robotName: string;
  robotColor: string;
  sequence: number[];
  entered: number[];
  solved: boolean;
  revealedMask?: boolean[];
  papersFound?: number;
  papersTotal?: number;
}

export interface CelsiusChatState {
  active: boolean;
  messages: Array<{ from: 'celsius' | 'player'; text: string }>;
  quickReplies: string[];
}

export interface BonusStageHud {
  active: boolean;
  phase: BonusStagePhase;
  monstersLeft: number;
  monstersTotal: number;
  timer: number;
  lives: number;
  maxLives: number;
  brokenStars: number;
  mapsCollected: number;
  robotsUnlocked: number;
  isHiding: boolean;
  onVine: boolean;
  checkpointReached: number;
  stageProgress: number;
  stageLabel: string;
  puzzle: RobotSafePuzzleState | null;
  twoPlayerCoop?: boolean;
  celsiusJoined?: boolean;
  celsiusChat?: CelsiusChatState | null;
  iceCubes?: number;
  iceCubesGoal?: number;
  snowmanBuilt?: boolean;
  hasWitchRemote?: boolean;
  gateFound?: boolean;
  gateOpened?: boolean;
  cluePapers?: number;
  cluePapersGoal?: number;
}

export interface AchievementToast {
  title: string;
  subtitle: string;
  key: number;
}

export interface HudSnapshot {
  mode: GameMode;
  previousModeBeforeOverlay: GameMode;
  score: number;
  runCoins: number;
  totalCoins: number;
  energy: number; // 0..100
  level: number;
  levelName: string;
  levelZone: string;
  levelProgress: number; // 0..1
  altitude: number;
  highScore: number;
  highestLevel: number;
  powerUps: ActivePowerUps;
  fps: number;
  endless: boolean;
  newRecord: boolean;
  defeatReason: 'ocean' | 'energy' | null;
  levelUpBanner: { level: number; name: string; zone: string; key: number } | null;
  powerUpBanner: { label: string; color: string; key: number } | null;
  starsCollected: number;
  starsGoal: number;
  bonusUsed?: boolean;
  bonusStage: BonusStageHud;
  achievementToast: AchievementToast | null;
}

export const BASE_BIRD_SKINS: BirdSkin[] = [
  {
    id: 'sky',
    name: 'Unicórnio Roxo',
    cost: 0,
    body: '#9333EA',
    belly: '#E9D5FF',
    wing: '#6B21A8',
    crest: '#C084FC',
    beak: '#FACC15',
    cheek: '#F472B6',
    pattern: 'scales',
    scaleColor: '#FACC15',
    description: 'Passarinho roxo com escamas amarelas e chifre de unicórnio!',
  },
  {
    id: 'red',
    name: 'Vermelho Rubi',
    cost: 40,
    body: '#EF4444',
    belly: '#FEE2E2',
    wing: '#B91C1C',
    crest: '#DC2626',
    beak: '#FBBF24',
    cheek: '#F97316',
    description: 'Valente e vibrante contra o céu.',
  },
  {
    id: 'sun',
    name: 'Amarelo Solar',
    cost: 60,
    body: '#FACC15',
    belly: '#FEF9C3',
    wing: '#EAB308',
    crest: '#F59E0B',
    beak: '#F97316',
    cheek: '#FB7185',
    description: 'Brilha forte nos dias ensolarados.',
  },
  {
    id: 'emerald',
    name: 'Verde Esmeralda',
    cost: 80,
    body: '#10B981',
    belly: '#D1FAE5',
    wing: '#047857',
    crest: '#34D399',
    beak: '#F59E0B',
    cheek: '#FB7185',
    description: 'Leve como a brisa da manhã.',
  },
  {
    id: 'flamingo',
    name: 'Rosa Flamingo',
    cost: 100,
    body: '#F472B6',
    belly: '#FCE7F3',
    wing: '#DB2777',
    crest: '#EC4899',
    beak: '#FBBF24',
    cheek: '#FB7185',
    description: 'Doce como glacê de donut.',
  },
  {
    id: 'phoenix',
    name: 'Laranja Fênix',
    cost: 130,
    body: '#F97316',
    belly: '#FFEDD5',
    wing: '#C2410C',
    crest: '#FACC15',
    beak: '#FEF08A',
    cheek: '#EF4444',
    description: 'Asas flamejantes do entardecer.',
  },
  {
    id: 'cosmic',
    name: 'Roxo Cósmico',
    cost: 160,
    body: '#8B5CF6',
    belly: '#EDE9FE',
    wing: '#6D28D9',
    crest: '#C084FC',
    beak: '#FBBF24',
    cheek: '#F472B6',
    description: 'Nascido entre nebulosas distantes.',
  },
  {
    id: 'gold',
    name: 'Dourado Estelar',
    cost: 220,
    body: '#F59E0B',
    belly: '#FFFBEB',
    wing: '#B45309',
    crest: '#FEF08A',
    beak: '#EA580C',
    cheek: '#F43F5E',
    description: 'Reluzente como um cometa raro.',
  },
  {
    id: 'rainbow',
    name: 'Arco-Íris',
    cost: 300,
    body: '#EC4899',
    belly: '#FFFFFF',
    wing: '#38BDF8',
    crest: '#FACC15',
    beak: '#F97316',
    cheek: '#FB7185',
    rainbow: true,
    description: 'Muda de cor em pleno voo!',
  },
];

export const BASE_OUTFIT_ITEMS: OutfitItem[] = [
  {
    id: 'none',
    name: 'Sem Roupa',
    cost: 0,
    slot: 'head',
    accent: '#94A3B8',
    style: 'none',
    description: 'Visual natural e leve.',
  },
  {
    id: 'scarf',
    name: 'Cachecol Aventura',
    cost: 35,
    slot: 'neck',
    accent: '#EF4444',
    accent2: '#FEF08A',
    style: 'scarf',
    description: 'Esvoaça enquanto você sobe.',
  },
  {
    id: 'bowtie',
    name: 'Gravata Borboleta',
    cost: 45,
    slot: 'neck',
    accent: '#8B5CF6',
    accent2: '#DDD6FE',
    style: 'bowtie',
    description: 'Elegância até nas alturas.',
  },
  {
    id: 'cap',
    name: 'Boné Esportivo',
    cost: 55,
    slot: 'head',
    accent: '#2563EB',
    accent2: '#FFFFFF',
    style: 'cap',
    description: 'Estilo rápido para o vento.',
  },
  {
    id: 'aviator',
    name: 'Óculos de Aviador',
    cost: 75,
    slot: 'eyes',
    accent: '#78350F',
    accent2: '#38BDF8',
    style: 'aviator',
    description: 'Clássico piloto dos céus.',
  },
  {
    id: 'sunhat',
    name: 'Chapéu de Sol',
    cost: 85,
    slot: 'head',
    accent: '#EAB308',
    accent2: '#EF4444',
    style: 'sunhat',
    description: 'Perfeito para os céus azuis.',
  },
  {
    id: 'cape',
    name: 'Capa de Herói',
    cost: 120,
    slot: 'back',
    accent: '#DC2626',
    accent2: '#FACC15',
    style: 'cape',
    description: 'Capa vibrante ao sabor do vento.',
  },
  {
    id: 'tiara',
    name: 'Tiara Estelar',
    cost: 140,
    slot: 'head',
    accent: '#38BDF8',
    accent2: '#E0F2FE',
    style: 'tiara',
    description: 'Estrela brilhante no topo.',
  },
  {
    id: 'crown',
    name: 'Coroa Real',
    cost: 180,
    slot: 'head',
    accent: '#FACC15',
    accent2: '#EF4444',
    style: 'crown',
    description: 'Rei de todas as nuvens e planetas.',
  },
  {
    id: 'helmet',
    name: 'Capacete Espacial',
    cost: 240,
    slot: 'full',
    accent: '#38BDF8',
    accent2: '#E2E8F0',
    style: 'helmet',
    description: 'Pronto para o Sistema Solar!',
  },
];

// --- Deterministic generator: 510 unique birds & 510 unique outfits ---
function hslHex(h: number, s: number, l: number): string {
  const hue = ((h % 360) + 360) % 360;
  const sat = Math.max(0, Math.min(100, s)) / 100;
  const lig = Math.max(0, Math.min(100, l)) / 100;
  const a = sat * Math.min(lig, 1 - lig);
  const f = (n: number) => {
    const k = (n + hue / 30) % 12;
    const col = lig - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
    return Math.round(255 * col)
      .toString(16)
      .padStart(2, '0');
  };
  return `#${f(0)}${f(8)}${f(4)}`;
}

const BIRD_THEMES = [
  'Dragão', 'Unicórnio', 'Cristal', 'Cometa', 'Galáxia', 'Fênix', 'Nebulosa',
  'Estrela', 'Coral', 'Safira', 'Rubi', 'Esmeralda', 'Turquesa', 'Tornado',
  'Aurora', 'Trovão', 'Brisa', 'Algodão', 'Sereia', 'Cosmos', 'Prisma',
  'Opala', 'Pérola', 'Vulcão', 'Gelo', 'Chama', 'Vento', 'Floco', 'Céu',
  'Lótus', 'Orquídea', 'Jade', 'Âmbar', 'Topázio', 'Titânio', 'Nuvem',
];

const BIRD_ADJECTIVES = [
  'Solar', 'Neon', 'Mágico', 'Dourado', 'Roxo', 'Azul', 'Verde', 'Rosa',
  'Coral', 'Lunar', 'Veloz', 'Doce', 'Real', 'Estelar', 'Brilhante', 'Turbo',
  'Fofo', 'Supremo', 'Radiante', 'Místico', 'Selvagem', 'Tropical', 'Polar',
  'Cósmico',
];

const BIRD_PATTERNS: BirdPattern[] = ['scales', 'spots', 'stripes', 'stars', 'none'];

const BIRD_PATTERN_DESC: Record<BirdPattern, string> = {
  scales: 'Escamas brilhantes que cintilam no voo.',
  spots: 'Pintas coloridas super estilosas.',
  stripes: 'Listras vibrantes de campeão dos céus.',
  stars: 'Estrelas mágicas espalhadas nas penas.',
  none: 'Plumagem lisa e cheia de cor.',
};

function generateExtraBirds(count: number): BirdSkin[] {
  const list: BirdSkin[] = [];
  for (let i = 0; i < count; i += 1) {
    const themeIdx = i % BIRD_THEMES.length;
    const adjIdx = Math.floor(i / BIRD_THEMES.length) % BIRD_ADJECTIVES.length;
    const cycle = Math.floor(i / (BIRD_THEMES.length * BIRD_ADJECTIVES.length));
    const num = 10 + i;

    const baseHue = (i * 137.508 + 22) % 360;
    const accentHue = (baseHue + 48 + (i % 5) * 28) % 360;
    const pattern: BirdPattern =
      i % 4 === 0 ? 'scales' : BIRD_PATTERNS[(i * 3 + 1) % BIRD_PATTERNS.length];
    const rainbow = i % 19 === 18;
    const nameBase = `${BIRD_THEMES[themeIdx]} ${BIRD_ADJECTIVES[adjIdx]}`;
    const name = cycle > 0 ? `${nameBase} ${cycle + 1}` : nameBase;

    const costTier = Math.floor(i / 25);
    const cost = Math.min(2400, 25 + (i % 25) * 15 + costTier * 95 + (rainbow ? 180 : 0));

    list.push({
      id: `bird_${num}`,
      name,
      cost,
      body: hslHex(baseHue, 78 + (i % 3) * 7, 48 + (i % 4) * 4),
      belly: hslHex((baseHue + 18) % 360, 82, 86),
      wing: hslHex((baseHue + 340) % 360, 74, 34 + (i % 3) * 5),
      crest: hslHex(accentHue, 88, 62),
      beak: hslHex(38 + (i % 3) * 8, 95, 56),
      cheek: hslHex((baseHue + 310) % 360, 85, 68),
      rainbow,
      pattern,
      scaleColor: hslHex((baseHue + 56 + (i % 4) * 22) % 360, 92, 60),
      description: rainbow
        ? 'Arco-íris raro que muda de cor voando!'
        : BIRD_PATTERN_DESC[pattern],
    });
  }
  return list;
}

export const BIRD_SKINS: BirdSkin[] = [...BASE_BIRD_SKINS, ...generateExtraBirds(501)];

const OUTFIT_STYLE_META: Array<{
  style: OutfitStyle;
  prefix: string;
  slot: OutfitItem['slot'];
  desc: string;
}> = [
  { style: 'scarf', prefix: 'Cachecol', slot: 'neck', desc: 'Cachecol leve que voa com o vento.' },
  { style: 'bowtie', prefix: 'Gravata', slot: 'neck', desc: 'Gravata borboleta cheia de charme.' },
  { style: 'cap', prefix: 'Boné', slot: 'head', desc: 'Boné esportivo para aventuras rápidas.' },
  { style: 'aviator', prefix: 'Óculos', slot: 'eyes', desc: 'Óculos de piloto para ver longe.' },
  { style: 'sunhat', prefix: 'Chapéu', slot: 'head', desc: 'Chapéu estiloso para dias de sol.' },
  { style: 'cape', prefix: 'Capa', slot: 'back', desc: 'Capa de herói esvoaçante.' },
  { style: 'tiara', prefix: 'Tiara', slot: 'head', desc: 'Tiara com estrela cintilante.' },
  { style: 'crown', prefix: 'Coroa', slot: 'head', desc: 'Coroa real de alto brilho.' },
  { style: 'helmet', prefix: 'Capacete', slot: 'full', desc: 'Capacete pronto para o espaço.' },
  { style: 'wizard', prefix: 'Chapéu Mágico', slot: 'head', desc: 'Chapéu de mago com estrela.' },
  { style: 'ninja', prefix: 'Faixa Ninja', slot: 'head', desc: 'Faixa veloz com fitas ao vento.' },
  { style: 'wings', prefix: 'Asas', slot: 'back', desc: 'Asas extras brilhantes nas costas.' },
];

const OUTFIT_COLORS = [
  { name: 'Rubi', h: 356, s: 86, l: 55, h2: 48 },
  { name: 'Coral', h: 14, s: 90, l: 60, h2: 52 },
  { name: 'Solar', h: 46, s: 95, l: 54, h2: 12 },
  { name: 'Lima', h: 86, s: 78, l: 48, h2: 185 },
  { name: 'Esmeralda', h: 152, s: 78, l: 44, h2: 48 },
  { name: 'Turquesa', h: 178, s: 82, l: 46, h2: 52 },
  { name: 'Celeste', h: 202, s: 90, l: 55, h2: 280 },
  { name: 'Safira', h: 224, s: 84, l: 54, h2: 46 },
  { name: 'Violeta', h: 266, s: 82, l: 58, h2: 188 },
  { name: 'Ametista', h: 284, s: 78, l: 56, h2: 48 },
  { name: 'Rosa', h: 326, s: 88, l: 62, h2: 188 },
  { name: 'Dourado', h: 42, s: 92, l: 52, h2: 345 },
  { name: 'Prata', h: 215, s: 18, l: 74, h2: 198 },
  { name: 'Neon', h: 132, s: 92, l: 52, h2: 300 },
  { name: 'Galáctico', h: 252, s: 86, l: 50, h2: 318 },
  { name: 'Doce', h: 340, s: 90, l: 72, h2: 192 },
  { name: 'Oceano', h: 194, s: 86, l: 42, h2: 46 },
  { name: 'Fogo', h: 22, s: 95, l: 52, h2: 52 },
  { name: 'Menta', h: 162, s: 74, l: 62, h2: 326 },
  { name: 'Lavanda', h: 268, s: 72, l: 74, h2: 48 },
  { name: 'Noturno', h: 230, s: 46, l: 28, h2: 50 },
  { name: 'Aurora', h: 170, s: 86, l: 52, h2: 295 },
];

const OUTFIT_EDITIONS = ['', 'Real', 'Estelar', 'Turbo', 'Mágico', 'Brilhante'];

function generateExtraOutfits(count: number): OutfitItem[] {
  const list: OutfitItem[] = [];
  for (let i = 0; i < count; i += 1) {
    const meta = OUTFIT_STYLE_META[i % OUTFIT_STYLE_META.length];
    const color = OUTFIT_COLORS[(Math.floor(i / OUTFIT_STYLE_META.length) + (i % 5) * 3) % OUTFIT_COLORS.length];
    const edIdx = Math.floor(i / (OUTFIT_STYLE_META.length * 4)) % OUTFIT_EDITIONS.length;
    const ed = OUTFIT_EDITIONS[edIdx];
    const num = 11 + i;

    const hueShift = (edIdx * 17 + Math.floor(i / 100) * 29) % 360;
    const accent = hslHex((color.h + hueShift) % 360, color.s, Math.min(72, Math.max(30, color.l + ((i % 3) - 1) * 5)));
    const accent2 = hslHex((color.h2 + hueShift) % 360, 92, 66);

    const nameRaw = ed ? `${meta.prefix} ${color.name} ${ed}` : `${meta.prefix} ${color.name}`;
    const lap = Math.floor(i / (OUTFIT_STYLE_META.length * 4 * OUTFIT_EDITIONS.length));
    const name = lap > 0 ? `${nameRaw} ${lap + 1}` : nameRaw;
    const cost = Math.min(2200, 30 + (i % 24) * 14 + Math.floor(i / 24) * 85);

    list.push({
      id: `outfit_${num}`,
      name,
      cost,
      slot: meta.slot,
      accent,
      accent2,
      style: meta.style,
      description: meta.desc,
    });
  }
  return list;
}

export const OUTFIT_ITEMS: OutfitItem[] = [...BASE_OUTFIT_ITEMS, ...generateExtraOutfits(500)];

export const CANDY_LABELS: Record<CandyKind, string> = {
  donut: 'Donut',
  lollipop: 'Pirulito',
  gumdrop: 'Bala de Goma',
  worm: 'Minhoquinha',
};

export const POWERUP_META: Record<PowerUpType, { label: string; color: string; duration: number }> = {
  shield: { label: 'Barreira', color: '#38BDF8', duration: 9 },
  superJump: { label: 'Pulo Super Alto', color: '#F472B6', duration: 1.4 },
  superSpeed: { label: 'Super Velocidade', color: '#FACC15', duration: 3.4 },
};

const LEVEL_THEMES: Array<{
  name: string;
  zoneLabel: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  sunOpacity: number;
  starsOpacity: number;
  nebulaOpacity: number;
  auroraOpacity: number;
  usePlanets: boolean;
  featuredBody: FeaturedSolarBody;
  musicMood: 'sunny' | 'twilight' | 'space';
}> = [
  // 1-5: Céu Azul Ensolarado
  { name: 'Céu Azul', zoneLabel: 'Céu Azul', skyTop: '#0E7FD6', skyMid: '#45AEF7', skyBottom: '#C8EEFF', sunOpacity: 1, starsOpacity: 0, nebulaOpacity: 0, auroraOpacity: 0, usePlanets: false, featuredBody: 'none', musicMood: 'sunny' },
  { name: 'Brisa Celeste', zoneLabel: 'Céu Azul', skyTop: '#1277CC', skyMid: '#4FA9F5', skyBottom: '#D4F2FF', sunOpacity: 1, starsOpacity: 0, nebulaOpacity: 0, auroraOpacity: 0, usePlanets: false, featuredBody: 'none', musicMood: 'sunny' },
  { name: 'Nuvens de Algodão', zoneLabel: 'Céu Azul', skyTop: '#0F6EC4', skyMid: '#429BE8', skyBottom: '#C2EAFF', sunOpacity: 0.96, starsOpacity: 0, nebulaOpacity: 0, auroraOpacity: 0, usePlanets: false, featuredBody: 'none', musicMood: 'sunny' },
  { name: 'Alto Azul', zoneLabel: 'Céu Azul', skyTop: '#0C63B8', skyMid: '#378EDB', skyBottom: '#B5E0FA', sunOpacity: 0.92, starsOpacity: 0, nebulaOpacity: 0, auroraOpacity: 0, usePlanets: false, featuredBody: 'none', musicMood: 'sunny' },
  { name: 'Sol Dourado', zoneLabel: 'Céu Azul', skyTop: '#1458A8', skyMid: '#4482D1', skyBottom: '#FFE3B8', sunOpacity: 0.9, starsOpacity: 0.05, nebulaOpacity: 0, auroraOpacity: 0, usePlanets: false, featuredBody: 'none', musicMood: 'sunny' },

  // 6-10: Escurecendo até o Sistema Solar
  { name: 'Pôr do Sol Coral', zoneLabel: 'Entardecer', skyTop: '#243C82', skyMid: '#A65479', skyBottom: '#F59A62', sunOpacity: 0.65, starsOpacity: 0.18, nebulaOpacity: 0, auroraOpacity: 0, usePlanets: false, featuredBody: 'none', musicMood: 'twilight' },
  { name: 'Crepúsculo Violeta', zoneLabel: 'Crepúsculo', skyTop: '#1E1D59', skyMid: '#6E367C', skyBottom: '#E06E6D', sunOpacity: 0.3, starsOpacity: 0.42, nebulaOpacity: 0.08, auroraOpacity: 0, usePlanets: false, featuredBody: 'none', musicMood: 'twilight' },
  { name: 'Hora Azul', zoneLabel: 'Estratosfera', skyTop: '#121747', skyMid: '#352E72', skyBottom: '#884F8A', sunOpacity: 0.08, starsOpacity: 0.65, nebulaOpacity: 0.16, auroraOpacity: 0.25, usePlanets: false, featuredBody: 'none', musicMood: 'twilight' },
  { name: 'Aurora Boreal', zoneLabel: 'Estratosfera', skyTop: '#090F2B', skyMid: '#13284F', skyBottom: '#2B3E6B', sunOpacity: 0, starsOpacity: 0.85, nebulaOpacity: 0.25, auroraOpacity: 0.65, usePlanets: false, featuredBody: 'none', musicMood: 'twilight' },
  { name: 'Porta do Espaço', zoneLabel: 'Exosfera', skyTop: '#060A1E', skyMid: '#0F183D', skyBottom: '#212257', sunOpacity: 0, starsOpacity: 0.95, nebulaOpacity: 0.38, auroraOpacity: 0.35, usePlanets: false, featuredBody: 'none', musicMood: 'space' },

  // 11-20: O Sistema Solar Inteiro (cada astro em destaque!)
  { name: 'O Sol', zoneLabel: 'Sistema Solar', skyTop: '#100805', skyMid: '#2E1306', skyBottom: '#592308', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.42, auroraOpacity: 0, usePlanets: true, featuredBody: 'sun', musicMood: 'space' },
  { name: 'Mercúrio', zoneLabel: 'Sistema Solar', skyTop: '#070812', skyMid: '#1A1C2B', skyBottom: '#343647', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.38, auroraOpacity: 0, usePlanets: true, featuredBody: 'mercury', musicMood: 'space' },
  { name: 'Vênus', zoneLabel: 'Sistema Solar', skyTop: '#0F0A06', skyMid: '#2D1D0D', skyBottom: '#593A16', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.48, auroraOpacity: 0, usePlanets: true, featuredBody: 'venus', musicMood: 'space' },
  { name: 'Terra e Lua', zoneLabel: 'Sistema Solar', skyTop: '#04081A', skyMid: '#0B1A42', skyBottom: '#16346E', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.45, auroraOpacity: 0.14, usePlanets: true, featuredBody: 'earth', musicMood: 'space' },
  { name: 'Marte', zoneLabel: 'Sistema Solar', skyTop: '#090612', skyMid: '#24121F', skyBottom: '#4A1F26', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.5, auroraOpacity: 0, usePlanets: true, featuredBody: 'mars', musicMood: 'space' },
  { name: 'Júpiter', zoneLabel: 'Sistema Solar', skyTop: '#090717', skyMid: '#241830', skyBottom: '#472B35', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.58, auroraOpacity: 0, usePlanets: true, featuredBody: 'jupiter', musicMood: 'space' },
  { name: 'Saturno', zoneLabel: 'Sistema Solar', skyTop: '#060816', skyMid: '#1E1B36', skyBottom: '#40344E', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.68, auroraOpacity: 0, usePlanets: true, featuredBody: 'saturn', musicMood: 'space' },
  { name: 'Urano', zoneLabel: 'Sistema Solar', skyTop: '#040B1A', skyMid: '#0B2B45', skyBottom: '#154D6E', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.72, auroraOpacity: 0.18, usePlanets: true, featuredBody: 'uranus', musicMood: 'space' },
  { name: 'Netuno', zoneLabel: 'Sistema Solar', skyTop: '#04071A', skyMid: '#091A4E', skyBottom: '#143380', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.78, auroraOpacity: 0.22, usePlanets: true, featuredBody: 'neptune', musicMood: 'space' },
  { name: 'Plutão', zoneLabel: 'Sistema Solar', skyTop: '#050516', skyMid: '#18143B', skyBottom: '#32255C', sunOpacity: 0, starsOpacity: 1, nebulaOpacity: 0.88, auroraOpacity: 0.2, usePlanets: true, featuredBody: 'pluto', musicMood: 'space' },
];

export const LEVELS: LevelConfig[] = LEVEL_THEMES.map((theme, idx) => {
  const level = idx + 1;
  const t = idx / 19; // 0..1
  return {
    level,
    ...theme,
    altitudeGoal: Math.round(110 + idx * 12),
    gapMin: Math.round(62 + t * 18),
    gapMax: Math.round(98 + t * 28),
    movingChance: Math.min(0.42, Math.max(0, (level - 2) * 0.025)),
    fragileChance: Math.min(0.22, Math.max(0, (level - 4) * 0.015)),
    springChance: 0.14 - t * 0.03,
    hazardChance: Math.min(0.28, 0.03 + t * 0.24),
    candyChance: 0.32 - t * 0.03,
    rainbowCandyChance: 0.22 + t * 0.06,
    coinChance: 0.42,
    energyDrainPerSec: 3.1 + t * 1.4,
  };
});

// Infinite Universe cycles after visiting the entire Solar System (Levels 21, 22, ... ∞)
const UNIVERSE_INFINITE_THEMES: Array<{
  namePrefix: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  auroraOpacity: number;
  featuredBody: FeaturedSolarBody;
}> = [
  { namePrefix: 'Galáxia Espiral', skyTop: '#040312', skyMid: '#170C3B', skyBottom: '#30145C', auroraOpacity: 0.38, featuredBody: 'galaxy' },
  { namePrefix: 'Nebulosa Esmeralda', skyTop: '#031214', skyMid: '#063B3A', skyBottom: '#0F5D52', auroraOpacity: 0.52, featuredBody: 'uranus' },
  { namePrefix: 'Supernova Dourada', skyTop: '#120B03', skyMid: '#301E08', skyBottom: '#5C3710', auroraOpacity: 0.28, featuredBody: 'sun' },
  { namePrefix: 'Anéis do Infinito', skyTop: '#090617', skyMid: '#211742', skyBottom: '#432B69', auroraOpacity: 0.35, featuredBody: 'saturn' },
  { namePrefix: 'Supernova Rosa', skyTop: '#140519', skyMid: '#3B0F3D', skyBottom: '#6B1F5C', auroraOpacity: 0.42, featuredBody: 'galaxy' },
  { namePrefix: 'Pulsar Celeste', skyTop: '#040C1F', skyMid: '#0C2C5C', skyBottom: '#164E8A', auroraOpacity: 0.58, featuredBody: 'neptune' },
  { namePrefix: 'Órbita de Júpiter', skyTop: '#0B0614', skyMid: '#291532', skyBottom: '#4C2540', auroraOpacity: 0.26, featuredBody: 'jupiter' },
  { namePrefix: 'Cosmos Carmesim', skyTop: '#16060D', skyMid: '#3D1024', skyBottom: '#6B1D3B', auroraOpacity: 0.32, featuredBody: 'mars' },
];

export function getLevelConfig(level: number): LevelConfig {
  const safeLevel = Math.max(1, Math.floor(level));
  if (safeLevel <= LEVELS.length) {
    return LEVELS[safeLevel - 1];
  }

  const over = safeLevel - LEVELS.length; // 1, 2, 3, ...
  const cycleIdx = (over - 1) % UNIVERSE_INFINITE_THEMES.length;
  const lap = Math.floor((over - 1) / UNIVERSE_INFINITE_THEMES.length) + 1;
  const theme = UNIVERSE_INFINITE_THEMES[cycleIdx];
  const ramp = 1 - Math.exp(-over * 0.14);

  return {
    level: safeLevel,
    name: lap > 1 ? `${theme.namePrefix} ${lap}` : theme.namePrefix,
    zoneLabel: 'Universo Infinito',
    skyTop: theme.skyTop,
    skyMid: theme.skyMid,
    skyBottom: theme.skyBottom,
    sunOpacity: 0,
    starsOpacity: 1,
    nebulaOpacity: 1,
    auroraOpacity: theme.auroraOpacity,
    usePlanets: true,
    featuredBody: theme.featuredBody,
    altitudeGoal: Math.min(480, Math.round(350 + over * 10)),
    gapMin: Math.round(80 + ramp * 12),
    gapMax: Math.round(126 + ramp * 14),
    movingChance: Math.min(0.56, 0.42 + ramp * 0.14),
    fragileChance: 0.18,
    springChance: 0.11,
    hazardChance: Math.min(0.42, 0.28 + ramp * 0.14),
    candyChance: Math.max(0.24, 0.29 - ramp * 0.05),
    rainbowCandyChance: Math.min(0.32, 0.28 + ramp * 0.04),
    coinChance: 0.45,
    energyDrainPerSec: Math.min(5.2, 4.5 + ramp * 0.7),
    musicMood: 'space',
  };
}
