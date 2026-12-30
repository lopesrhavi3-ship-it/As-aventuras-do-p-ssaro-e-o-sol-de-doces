import { gameAudio } from './audio';
import {
  AdventureEntityState,
  AdventureItemKind,
  AdventureRobotState,
  AdventureSceneData,
  Scene3DRenderer,
  SceneBubbleShotState,
  SceneCandyState,
  SceneCoinState,
  SceneHazardState,
  SceneParticleState,
  ScenePlatformState,
  SceneSeaMonsterState,
  SceneStarState,
} from './scene3d';
import {
  BonusStagePhase,
  CANDY_LABELS,
  CandyKind,
  CelsiusChatState,
  GameMode,
  GameSettings,
  getLevelConfig as resolveLevelConfig,
  HudSnapshot,
  LevelConfig,
  PlanetVariant,
  PlatformKind,
  POWERUP_META,
  PowerUpType,
  RobotSafePuzzleState,
  SaveData,
  SeaMonsterKind,
} from './types';

interface SimPlatform extends ScenePlatformState {
  vx: number;
  baseX: number;
}

interface SimCandy extends SceneCandyState {
  powerUp?: PowerUpType;
}

interface SimHazard extends SceneHazardState {
  vx: number;
  minX: number;
  maxX: number;
  telegraph: number;
}

interface SimParticle extends SceneParticleState {
  vx: number;
  vy: number;
  vz?: number;
}

interface SimBubbleShot extends SceneBubbleShotState {
  vx: number;
  vy: number;
  life: number;
}

interface SimBird {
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
  energy: number;
  shield: number;
  superJump: number;
  superSpeed: number;
  hitFlash: number;
}

const GRAVITY = -1120;
const BASE_BOUNCE_VY = 715;
const SPRING_BOUNCE_VY = 1120;
const SUPER_JUMP_VY = 1480;
const FLAP_VY = 500;
const MAX_FALL_SPEED = -920;
const BIRD_RADIUS = 19;
const PIXELS_PER_METER = 16;
const STARS_GOAL = 7;

const DIVE_DURATION = 1.35;
const SPLASH_DURATION = 1.05;
const GEARING_DURATION = 2.05;
const VICTORY_DURATION = 1.65;
const ASCEND_DURATION = 1.55;
const DRY_DURATION = 1.95;
const MAX_BONUS_LIVES = 10;

interface SimAdvEntity extends AdventureEntityState {
  vx: number;
  vy: number;
  defeated?: boolean;
  safeRobotName?: string;
  safeRobotColor?: string;
  puzzleSeq?: number[];
}

interface SimAdvRobot extends AdventureRobotState {
  zapCooldown: number;
}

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
const BONUS_MONSTERS_TOTAL = 60;
const MAX_CONCURRENT_MONSTERS = 6;
const MONSTER_KINDS: SeaMonsterKind[] = [
  'angler',
  'octoblob',
  'puffer',
  'eel',
];

export class SkyBirdEngine {
  private scene3d: Scene3DRenderer;
  private domEl: HTMLCanvasElement;
  private container: HTMLElement;
  private onHud: (snapshot: HudSnapshot) => void;
  private onSave: (data: SaveData) => void;

  private save: SaveData;
  private mode: GameMode = 'TITLE';
  private previousModeBeforeOverlay: GameMode = 'TITLE';

  private rafId = 0;
  private lastTs = 0;
  private lastRenderTs = 0;
  private hudTimer = 0;
  private fpsSamples: number[] = [];
  private currentFps = 60;

  private width = 420;
  private height = 720;
  private laneWidth = 420;
  private laneOffsetX = 0;

  private time = 0;
  private cameraY = 0;
  private oceanY = 48;
  private startY = 120;
  private maxAltitude = 0;
  private level = 1;
  private levelStartAltitude = 0;
  private levelBlend = 0;
  private endless = false;

  private score = 0;
  private runCoins = 0;
  private newRecord = false;
  private defeatReason: 'ocean' | 'energy' | null = null;
  private splashTime = 0;

  // 7-Star Underwater Bonus Stage state
  private starsCollected = 0;
  private bonusUsedThisRun = false;
  private bonusPhase: BonusStagePhase = 'none';
  private bonusTimer = 0;
  private bonusDuration = 1;
  private gogglesSfxPlayed = false;
  private exitSplashPlayed = false;
  private dryFlapSfxTimer = 0;
  private diveStartY = 0;
  private diveTargetOceanY = 0;
  private savedSkyState: {
    birdX: number;
    birdY: number;
    cameraY: number;
    oceanY: number;
  } | null = null;
  private monsters: SceneSeaMonsterState[] = [];
  private monstersTotal = 0;
  private monstersSpawned = 0;
  private monstersDefeated = 0;
  private shots: SimBubbleShot[] = [];
  private autoShotTimer = 0;
  private manualShotCooldown = 0;
  private achievementToast: HudSnapshot['achievementToast'] = null;
  private achievementTimer = 0;

  // Extended Bonus Adventure state (Starfish Escape -> Dino Island -> Snake Island -> Cloud Ascent)
  private advLives = MAX_BONUS_LIVES;
  private advBrokenStars = 0;
  private advMaps = 0;
  private advRobotsUnlocked = 0;
  private advCheckpoint = 0;
  private advRespawnY = -120;
  private advScrollY = 0;
  private advProgress = 0;
  private advGoal = 1;
  private advIsHiding = false;
  private advOnVine = false;
  private advVineTimer = 0;
  private advEntities: SimAdvEntity[] = [];
  private advRobots: SimAdvRobot[] = [];
  private advBeamTarget: AdventureSceneData['beamTarget'] = null;
  private advBeamTimer = 0;
  private advPuzzle: RobotSafePuzzleState | null = null;
  private advPuzzleCooldown = 0;
  private advStageLabel = '';
  private advCluePapersFound = 0;
  private advCluePapersGoal = 4;
  private advFoundMask: boolean[] = [false, false, false, false];

  // Celsius, Alaska, Witch Swamp, Desert & 2-Player Co-op state
  private twoPlayerCoop = false;
  private p2Bird: SimBird | null = null;
  private celsiusJoined = false;
  private celsiusChat: CelsiusChatState | null = null;
  private advIceCubes = 0;
  private readonly ICE_CUBES_GOAL = 4;
  private advSnowmanBuilt = false;
  private advHasWitchRemote = false;
  private advGateFound = false;
  private advGateOpened = false;
  private celsiusScareTriggered = false;

  private shakeMag = 0;
  private hitstopTimer = 0;
  private bannerCounter = 1;
  private levelUpBanner: HudSnapshot['levelUpBanner'] = null;
  private powerUpBanner: HudSnapshot['powerUpBanner'] = null;
  private bannerTimers = { level: 0, power: 0 };

  private highestSpawnedY = 0;
  private platformsSinceStar = 0;
  private nextId = 1;

  private bird: SimBird;
  private platforms: SimPlatform[] = [];
  private candies: SimCandy[] = [];
  private coins: SceneCoinState[] = [];
  private stars: SceneStarState[] = [];
  private hazards: SimHazard[] = [];
  private particles: SimParticle[] = [];

  // Input state
  private keys = { left: false, right: false, up: false, down: false };
  private touchMove = 0;
  private touchMoveY = 0;
  private pointerActive = false;
  private pointerTargetLaneX: number | null = null;
  private pointerTargetWorldY: number | null = null;
  private pointerStartY = 0;
  private lastTapTs = 0;
  private flapCooldown = 0;
  private flapBuffer = 0;
  private pickupCombo = 0;
  private comboTimer = 0;

  constructor(
    container: HTMLElement,
    save: SaveData,
    onHud: (snapshot: HudSnapshot) => void,
    onSave: (data: SaveData) => void
  ) {
    this.container = container;
    this.scene3d = new Scene3DRenderer(container);
    this.domEl = this.scene3d.getDomElement();
    this.save = save;
    this.onHud = onHud;
    this.onSave = onSave;

    gameAudio.configure(save.settings.musicEnabled, save.settings.sfxEnabled);

    this.bird = this.createInitialBird();
    this.resize();
    this.setupTitleDemo();
    this.bindEvents();
  }

  private createInitialBird(): SimBird {
    return {
      x: this.laneWidth * 0.5,
      y: 190,
      vx: 0,
      vy: 420,
      facing: 1,
      squashX: 1,
      squashY: 1,
      wingPhase: 0,
      skinId: this.save.equippedBird,
      outfitId: this.save.equippedOutfit,
      energy: 100,
      shield: 0,
      superJump: 0,
      superSpeed: 0,
      hitFlash: 0,
    };
  }

  public start(): void {
    this.lastTs = performance.now();
    this.lastRenderTs = this.lastTs;
    const loop = (ts: number) => {
      this.rafId = window.requestAnimationFrame(loop);
      this.tick(ts);
    };
    this.rafId = window.requestAnimationFrame(loop);
  }

  public destroy(): void {
    window.cancelAnimationFrame(this.rafId);
    gameAudio.stopMusic();
    this.unbindEvents();
    this.scene3d.dispose();
  }

  public syncSave(save: SaveData): void {
    this.save = save;
    this.bird.skinId = save.equippedBird;
    this.bird.outfitId = save.equippedOutfit;
    gameAudio.configure(save.settings.musicEnabled, save.settings.sfxEnabled);
    this.emitHud();
  }

  public updateSettings(settings: GameSettings): void {
    this.save = { ...this.save, settings };
    gameAudio.configure(settings.musicEnabled, settings.sfxEnabled);
    this.scene3d.resize(this.width, this.height, settings.graphics);
    this.onSave(this.save);
    this.emitHud();
  }

  public startNewGame(startLevel = 1): void {
    gameAudio.unlock();
    gameAudio.click();
    this.level = Math.max(1, Math.floor(startLevel));
    this.levelBlend = this.level - 1;
    this.endless = true;
    this.score = 0;
    this.runCoins = 0;
    this.newRecord = false;
    this.defeatReason = null;
    this.splashTime = 0;
    this.maxAltitude = 0;
    this.levelStartAltitude = 0;
    this.shakeMag = 0;
    this.hitstopTimer = 0;
    this.pickupCombo = 0;
    this.comboTimer = 0;
    this.levelUpBanner = null;
    this.powerUpBanner = null;

    // Reset bonus stage state
    this.starsCollected = 0;
    this.bonusUsedThisRun = false;
    this.bonusPhase = 'none';
    this.bonusTimer = 0;
    this.bonusDuration = 1;
    this.gogglesSfxPlayed = false;
    this.savedSkyState = null;
    this.monsters = [];
    this.monstersTotal = 0;
    this.monstersSpawned = 0;
    this.monstersDefeated = 0;
    this.shots = [];
    this.achievementToast = null;
    this.achievementTimer = 0;
    this.platformsSinceStar = 0;
    this.resetAdventureState();

    this.cameraY = 0;
    this.oceanY = 46;
    this.startY = 120;

    this.platforms = [];
    this.candies = [];
    this.coins = [];
    this.stars = [];
    this.hazards = [];
    this.particles = [];

    this.bird = this.createInitialBird();
    this.bird.x = this.laneWidth * 0.5;
    this.bird.y = 148;
    this.bird.vy = BASE_BOUNCE_VY;
    this.bird.energy = 100;

    // Wide safe launch cloud directly beneath bird
    this.platforms.push({
      id: this.nextId++,
      x: this.laneWidth * 0.5,
      baseX: this.laneWidth * 0.5,
      y: 112,
      w: Math.min(180, this.laneWidth * 0.44),
      h: 32,
      kind: this.getLevelConfig(this.level).usePlanets ? 'planet' : 'cloud',
      planetVariant: 'earth',
      broken: false,
      bounceAnim: 0,
      hasSpring: false,
      vx: 0,
    });

    this.highestSpawnedY = 112;
    this.generateWorldUpTo(this.cameraY + this.height + 900);

    // Welcoming coins + first golden star right above start!
    this.coins.push({ id: this.nextId++, x: this.laneWidth * 0.5 - 32, y: 235, phase: 0, collected: false });
    this.coins.push({ id: this.nextId++, x: this.laneWidth * 0.5 + 32, y: 235, phase: 0.7, collected: false });
    this.stars.push({ id: this.nextId++, x: this.laneWidth * 0.5, y: 315, phase: 0.2, collected: false });

    this.mode = 'PLAYING';
    gameAudio.setMood(this.getLevelConfig(this.level).musicMood);
    gameAudio.startMusic();
    this.emitHud();
  }

  public continueEndless(): void {
    gameAudio.click();
    this.endless = true;
    this.mode = 'PLAYING';
    this.bird.vy = Math.max(this.bird.vy, BASE_BOUNCE_VY * 1.1);
    this.bird.energy = 100;
    gameAudio.startMusic();
    this.emitHud();
  }

  public openOverlay(overlay: 'PAUSED' | 'WARDROBE' | 'OPTIONS'): void {
    gameAudio.unlock();
    gameAudio.click();
    if (this.mode !== 'PAUSED' && this.mode !== 'WARDROBE' && this.mode !== 'OPTIONS') {
      this.previousModeBeforeOverlay = this.mode;
    }
    this.mode = overlay;
    if (overlay === 'PAUSED' || overlay === 'WARDROBE') {
      this.clearInputs();
    }
    this.emitHud();
  }

  public closeOverlay(): void {
    gameAudio.click();
    this.mode = this.previousModeBeforeOverlay;
    this.clearInputs();
    this.emitHud();
  }

  public returnToTitle(): void {
    gameAudio.click();
    this.clearInputs();
    this.setupTitleDemo();
    this.mode = 'TITLE';
    this.emitHud();
  }

  public setMoveInput(dir: -1 | 0 | 1): void {
    this.touchMove = dir;
    if (dir === 0) this.touchMoveY = 0;
  }

  public setMoveVector(mx: number, my: number): void {
    this.touchMove = Number.isFinite(mx) ? Math.max(-1, Math.min(1, mx)) : 0;
    this.touchMoveY = Number.isFinite(my) ? Math.max(-1, Math.min(1, my)) : 0;
  }

  public triggerFlap(): void {
    gameAudio.unlock();
    if (this.mode !== 'PLAYING') return;
    if (this.bonusPhase === 'swimming') {
      this.fireBubbleShot(true);
    } else if (
      this.bonusPhase === 'starfishEscape' ||
      this.bonusPhase === 'dinoIsland' ||
      this.bonusPhase === 'snakeIsland' ||
      this.bonusPhase === 'celsiusCavern' ||
      this.bonusPhase === 'alaskaStage' ||
      this.bonusPhase === 'witchSwamp' ||
      this.bonusPhase === 'desertStage' ||
      this.bonusPhase === 'cloudAscent'
    ) {
      if (this.advPuzzle?.active || this.celsiusChat?.active) return;
      this.bird.vy = Math.max(this.bird.vy, this.advOnVine ? 420 : 560);
      this.bird.squashX = 0.86;
      this.bird.squashY = 1.2;
      gameAudio.flap();
    } else if (this.bonusPhase === 'none') {
      this.flapBuffer = 0.14;
    }
  }

  public submitPuzzleDigit(digit: number): void {
    if (!this.advPuzzle || !this.advPuzzle.active || this.advPuzzle.solved) return;
    gameAudio.unlock();
    const nextIdx = this.advPuzzle.entered.length;
    const expected = this.advPuzzle.sequence[nextIdx];
    if (digit === expected) {
      gameAudio.star(nextIdx + 2);
      const entered = [...this.advPuzzle.entered, digit];
      if (entered.length >= this.advPuzzle.sequence.length) {
        this.advPuzzle = { ...this.advPuzzle, entered, solved: true, active: false };
        this.unlockSafeRobot(this.advPuzzle.safeId);
      } else {
        this.advPuzzle = { ...this.advPuzzle, entered };
      }
      this.emitHud();
    } else {
      gameAudio.hitHazard();
      this.advPuzzle = { ...this.advPuzzle, entered: [] };
      this.emitHud();
    }
  }

  public closePuzzle(): void {
    if (this.advPuzzle) {
      this.advPuzzle = null;
      this.advPuzzleCooldown = 1.4;
      this.emitHud();
    }
  }

  public toggleTwoPlayerCoop(): void {
    gameAudio.unlock();
    gameAudio.click();
    this.twoPlayerCoop = !this.twoPlayerCoop;
    if (this.twoPlayerCoop) {
      this.p2Bird = this.createInitialBird();
      this.p2Bird.skinId = 'red';
      this.p2Bird.outfitId = 'cap';
      this.p2Bird.x = Math.max(40, this.bird.x - 48);
      this.p2Bird.y = this.bird.y;
      this.showAchievement('2 Jogadores Ativado!', 'P1: Setas | P2: A, D e W!', 3.2);
    } else {
      this.p2Bird = null;
    }
    this.emitHud();
  }

  public sendCelsiusMessage(text: string): void {
    if (!this.celsiusChat) return;
    gameAudio.unlock();
    gameAudio.click();
    const clean = text.trim().slice(0, 60);
    if (!clean) return;
    const low = clean.toLowerCase();
    let reply = 'Que legal! Minhas duas caudas giram para voar e proteger vocês!';
    if (low.includes('fogo') || low.includes('poder')) {
      reply = 'Olha só meu poder de fogo! Vou espantar os gansos agora!';
      this.triggerCelsiusScare();
    } else if (low.includes('oi') || low.includes('olá') || low.includes('amigo')) {
      reply = 'Oi, amigo! Eu sou o Celsius! Vamos juntos até o Alasca!';
    } else if (low.includes('ganso') || low.includes('medo')) {
      reply = 'Não tenha medo! Meu fogo quentinho faz eles correrem rapidinho!';
      this.triggerCelsiusScare();
    }
    this.celsiusChat = {
      ...this.celsiusChat,
      messages: [
        ...this.celsiusChat.messages.slice(-4),
        { from: 'player', text: clean },
        { from: 'celsius', text: reply },
      ],
    };
    this.emitHud();
  }

  public closeCelsiusChat(): void {
    if (this.celsiusChat) {
      this.celsiusChat = { ...this.celsiusChat, active: false };
      this.triggerCelsiusScare();
      this.emitHud();
    }
  }

  private triggerCelsiusScare(): void {
    if (this.celsiusScareTriggered) return;
    this.celsiusScareTriggered = true;
    this.celsiusJoined = true;
    gameAudio.fireRoar();
    this.shakeMag = Math.max(this.shakeMag, 8);
    for (const e of this.advEntities) {
      if (e.kind === 'hunterKid' || e.kind === 'giantGoose') {
        e.vx = e.x < this.laneWidth * 0.5 ? -260 : 260;
        e.dir = e.vx >= 0 ? 1 : -1;
        this.spawnSparkles(e.x, e.y + 30, '#F97316', 10);
      }
    }
    this.showAchievement('Celsius espantou todo mundo!', 'Agora entre no portal para o Alasca!', 3.8);
  }

  private resetAdventureState(): void {
    this.advLives = MAX_BONUS_LIVES;
    this.advBrokenStars = 0;
    this.advMaps = 0;
    this.advRobotsUnlocked = 0;
    this.advCheckpoint = 0;
    this.advRespawnY = -120;
    this.advScrollY = 0;
    this.advProgress = 0;
    this.advGoal = 1;
    this.advIsHiding = false;
    this.advOnVine = false;
    this.advVineTimer = 0;
    this.advEntities = [];
    this.advRobots = [];
    this.advBeamTarget = null;
    this.advBeamTimer = 0;
    this.advPuzzle = null;
    this.advPuzzleCooldown = 0;
    this.advStageLabel = '';
    this.celsiusJoined = false;
    this.celsiusChat = null;
    this.advIceCubes = 0;
    this.advSnowmanBuilt = false;
    this.advHasWitchRemote = false;
    this.advGateFound = false;
    this.advGateOpened = false;
    this.celsiusScareTriggered = false;
    if (!this.twoPlayerCoop) this.p2Bird = null;
  }

  private unlockSafeRobot(safeId: number): void {
    const safe = this.advEntities.find((e) => e.id === safeId);
    if (!safe || safe.active) return;
    safe.active = true;
    const color = safe.safeRobotColor ?? '#38BDF8';
    const name = safe.safeRobotName ?? 'Robô Turbo';
    this.advRobotsUnlocked += 1;
    this.advRobots.push({
      id: this.nextId++,
      x: this.bird.x - 42,
      y: this.bird.y + 36,
      color,
      zapCooldown: 0.4,
    });
    this.score += 300;
    this.runCoins += 25;
    this.save = { ...this.save, coins: this.save.coins + 25 };
    this.onSave(this.save);
    gameAudio.safeUnlock();
    this.spawnRainbowBurst(safe.x, safe.y + 24);
    this.showAchievement(`${name} Desbloqueado!`, 'Seu robô agora derrota os monstros!', 3.8);
    this.advPuzzle = null;
  }

  private setupTitleDemo(): void {
    this.cameraY = 0;
    this.oceanY = 64;
    this.level = 1;
    this.levelBlend = 0;
    this.bonusPhase = 'none';
    this.starsCollected = 0;
    this.bonusUsedThisRun = false;
    this.monsters = [];
    this.shots = [];
    this.platforms = [];
    this.candies = [];
    this.coins = [];
    this.stars = [];
    this.hazards = [];
    this.particles = [];
    this.achievementToast = null;
    this.resetAdventureState();

    const cx = this.laneWidth * 0.5;
    this.platforms.push(
      { id: 1, x: cx, baseX: cx, y: 155, w: 124, h: 30, kind: 'cloud', planetVariant: 'earth', broken: false, bounceAnim: 0, hasSpring: false, vx: 0 },
      { id: 2, x: cx - 125, baseX: cx - 125, y: 245, w: 108, h: 28, kind: 'cloud', planetVariant: 'earth', broken: false, bounceAnim: 0, hasSpring: false, vx: 0 },
      { id: 3, x: cx + 122, baseX: cx + 122, y: 265, w: 112, h: 28, kind: 'cloud', planetVariant: 'earth', broken: false, bounceAnim: 0, hasSpring: false, vx: 0 },
      { id: 4, x: cx - 10, baseX: cx - 10, y: 385, w: 102, h: 28, kind: 'cloud', planetVariant: 'earth', broken: false, bounceAnim: 0, hasSpring: false, vx: 0 },
      { id: 5, x: cx + 130, baseX: cx + 130, y: 465, w: 96, h: 26, kind: 'cloud', planetVariant: 'earth', broken: false, bounceAnim: 0, hasSpring: false, vx: 0 },
      { id: 6, x: cx - 135, baseX: cx - 135, y: 495, w: 98, h: 26, kind: 'cloud', planetVariant: 'earth', broken: false, bounceAnim: 0, hasSpring: false, vx: 0 }
    );

    this.candies.push(
      { id: 10, x: cx - 125, y: 312, kind: 'donut', rainbow: true, powerUp: 'shield', phase: 0.2, collected: false },
      { id: 11, x: cx + 122, y: 332, kind: 'lollipop', rainbow: false, phase: 1.4, collected: false },
      { id: 12, x: cx - 10, y: 452, kind: 'worm', rainbow: true, powerUp: 'superJump', phase: 2.3, collected: false }
    );

    this.coins.push(
      { id: 20, x: cx - 45, y: 295, phase: 0, collected: false },
      { id: 21, x: cx + 45, y: 315, phase: 1, collected: false }
    );

    this.stars.push(
      { id: 30, x: cx - 95, y: 410, phase: 0.4, collected: false },
      { id: 31, x: cx + 95, y: 430, phase: 1.8, collected: false }
    );

    this.bird = this.createInitialBird();
    this.bird.x = cx;
    this.bird.y = 225;
    this.bird.vy = 520;
    this.bird.energy = 100;
    gameAudio.setMood('sunny');
  }

  private getLevelConfig(level: number): LevelConfig {
    return resolveLevelConfig(level);
  }

  private resize = (): void => {
    const rect = this.container.getBoundingClientRect();
    this.width = Math.max(300, Math.round(rect.width || window.innerWidth));
    this.height = Math.max(420, Math.round(rect.height || window.innerHeight));
    this.laneWidth = Math.min(this.width, Math.max(360, Math.min(540, this.height * 0.68)));
    this.laneOffsetX = (this.width - this.laneWidth) * 0.5;
    this.scene3d.resize(this.width, this.height, this.save.settings.graphics);
  };

  private handleKeyDown = (e: KeyboardEvent): void => {
    if (['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Space', ' '].includes(e.key)) {
      e.preventDefault();
    }
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = true;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = true;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
      this.keys.up = true;
      if (this.mode === 'PLAYING' && this.bonusPhase === 'none') {
        this.flapBuffer = 0.14;
      }
    }
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.keys.down = true;
    if (e.key === ' ') {
      if (this.mode === 'PLAYING') {
        if (this.bonusPhase === 'swimming') {
          this.fireBubbleShot(true);
        } else if (this.bonusPhase === 'none') {
          this.flapBuffer = 0.14;
        }
      } else if (this.mode === 'TITLE') {
        this.startNewGame(1);
      }
    }
    if (e.key === 'Escape' || e.key === 'p' || e.key === 'P') {
      if (this.mode === 'PLAYING') {
        this.openOverlay('PAUSED');
      } else if (this.mode === 'PAUSED' || this.mode === 'WARDROBE' || this.mode === 'OPTIONS') {
        this.closeOverlay();
      }
    }
    if (e.key === 'Enter' && this.mode === 'TITLE') {
      this.startNewGame(1);
    }
  };

  private handleKeyUp = (e: KeyboardEvent): void => {
    if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') this.keys.left = false;
    if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') this.keys.right = false;
    if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') this.keys.up = false;
    if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') this.keys.down = false;
  };

  private handleBlur = (): void => {
    this.clearInputs();
  };

  private clearInputs(): void {
    this.keys.left = false;
    this.keys.right = false;
    this.keys.up = false;
    this.keys.down = false;
    this.touchMove = 0;
    this.touchMoveY = 0;
    this.pointerActive = false;
    this.pointerTargetLaneX = null;
    this.pointerTargetWorldY = null;
  }

  private mapPointerToWorld(e: PointerEvent): { laneX: number; underY: number } {
    const rect = this.domEl.getBoundingClientRect();
    const px = e.clientX - rect.left;
    const py = e.clientY - rect.top;
    const laneX = px - this.laneOffsetX;
    // Center underwater arena vertically around y ∈ [-190, 190]
    const normY = 0.5 - py / Math.max(1, rect.height);
    const underY = normY * 390;
    return { laneX, underY };
  }

  private handlePointerDown = (e: PointerEvent): void => {
    if (this.mode !== 'PLAYING') return;
    gameAudio.unlock();
    this.pointerActive = true;
    const { laneX, underY } = this.mapPointerToWorld(e);
    this.pointerTargetLaneX = laneX;
    this.pointerTargetWorldY = underY;
    this.pointerStartY = e.clientY;
    if (this.bonusPhase === 'swimming') {
      this.fireBubbleShot(true);
    } else if (this.bonusPhase === 'none') {
      const now = performance.now();
      if (now - this.lastTapTs < 260) {
        this.flapBuffer = 0.14;
      }
      this.lastTapTs = now;
    }
  };

  private handlePointerMove = (e: PointerEvent): void => {
    if (!this.pointerActive || this.mode !== 'PLAYING') return;
    const { laneX, underY } = this.mapPointerToWorld(e);
    this.pointerTargetLaneX = laneX;
    this.pointerTargetWorldY = underY;
    if (this.bonusPhase === 'none' && this.pointerStartY - e.clientY > 44) {
      this.flapBuffer = 0.14;
      this.pointerStartY = e.clientY;
    }
  };

  private handlePointerUp = (): void => {
    this.pointerActive = false;
    this.pointerTargetLaneX = null;
    this.pointerTargetWorldY = null;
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
    const fpsLimit = this.save.settings.fpsLimit;
    if (fpsLimit > 0) {
      const minFrameMs = 1000 / fpsLimit - 1.5;
      if (ts - this.lastRenderTs < minFrameMs) return;
    }

    const rawDt = (ts - this.lastTs) / 1000;
    this.lastTs = ts;
    this.lastRenderTs = ts;
    const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

    if (rawDt > 0) {
      this.fpsSamples.push(1 / rawDt);
      if (this.fpsSamples.length > 20) this.fpsSamples.shift();
      this.currentFps = Math.round(
        this.fpsSamples.reduce((a, b) => a + b, 0) / this.fpsSamples.length
      );
    }

    if (this.mode === 'TITLE') {
      this.updateTitleDemo(dt);
    } else if (this.mode === 'PLAYING') {
      if (this.bonusPhase !== 'none') {
        this.updateBonusStage(dt);
      } else {
        this.updatePlaying(dt);
      }
    } else if (this.mode === 'GAME_OVER' && this.splashTime > 0) {
      this.time += dt;
      this.splashTime = Math.max(0, this.splashTime - dt);
      this.updateParticles(dt);
      this.shakeMag *= Math.pow(0.05, dt);
    } else {
      this.time += dt * 0.4;
      this.bird.wingPhase += dt * 3;
    }

    if (this.achievementTimer > 0) {
      this.achievementTimer -= dt;
      if (this.achievementTimer <= 0) this.achievementToast = null;
    }

    const shakeX = this.shakeMag > 0.2 ? (Math.random() * 2 - 1) * this.shakeMag : 0;
    const shakeY = this.shakeMag > 0.2 ? (Math.random() * 2 - 1) * this.shakeMag : 0;
    const bonusProgress =
      this.bonusPhase === 'none'
        ? 0
        : Math.max(0, Math.min(1, this.bonusTimer / Math.max(0.01, this.bonusDuration)));

    const isAdvPhase =
      this.bonusPhase === 'starfishEscape' ||
      this.bonusPhase === 'dinoIsland' ||
      this.bonusPhase === 'snakeIsland' ||
      this.bonusPhase === 'celsiusCavern' ||
      this.bonusPhase === 'alaskaStage' ||
      this.bonusPhase === 'witchSwamp' ||
      this.bonusPhase === 'desertStage' ||
      this.bonusPhase === 'cloudAscent';

    const adventure: AdventureSceneData | null = isAdvPhase
      ? {
          scrollY: this.advScrollY,
          entities: this.advEntities.filter((e) => !e.defeated),
          robots: this.advRobots,
          isHiding: this.advIsHiding,
          beamTarget: this.advBeamTimer > 0 ? this.advBeamTarget : null,
        }
      : null;

    this.scene3d.render({
      width: this.width,
      height: this.height,
      laneWidth: this.laneWidth,
      cameraY: this.cameraY,
      oceanY: this.oceanY,
      time: this.time,
      levelBlend: this.levelBlend,
      graphics: this.save.settings.graphics,
      brightness: this.save.settings.brightness,
      shakeX,
      shakeY,
      bird: this.bird,
      partnerBird: isAdvPhase && this.twoPlayerCoop ? this.p2Bird : null,
      ropeTension: 0.25,
      platforms: this.platforms,
      candies: this.candies,
      coins: this.coins,
      stars: this.stars,
      hazards: this.hazards,
      particles: this.particles,
      bonusPhase: this.bonusPhase,
      bonusProgress,
      monsters: this.monsters,
      shots: this.shots,
      adventure,
      isTitleDemo: this.mode === 'TITLE',
    });

    this.hudTimer += dt;
    if (this.hudTimer >= 0.08) {
      this.hudTimer = 0;
      this.emitHud();
    }
  }

  private updateTitleDemo(dt: number): void {
    this.time += dt;
    this.bird.wingPhase += dt * 11;

    this.bird.vy += GRAVITY * 0.72 * dt;
    this.bird.y += this.bird.vy * dt;
    this.bird.x = this.laneWidth * 0.5 + Math.sin(this.time * 0.9) * 32;
    this.bird.facing = Math.cos(this.time * 0.9) >= 0 ? 1 : -1;

    const home = this.platforms[0];
    if (home && this.bird.vy < 0 && this.bird.y <= home.y + 34) {
      this.bird.y = home.y + 34;
      this.bird.vy = 540;
      this.bird.squashX = 1.24;
      this.bird.squashY = 0.78;
      home.bounceAnim = 1;
      this.spawnCloudPuff(this.bird.x, home.y + 18, '#FFFFFF', 5);
    }

    for (const p of this.platforms) {
      p.bounceAnim = Math.max(0, p.bounceAnim - dt * 4.5);
    }
    this.bird.squashX += (1 - this.bird.squashX) * Math.min(1, dt * 10);
    this.bird.squashY += (1 - this.bird.squashY) * Math.min(1, dt * 10);
    this.updateParticles(dt);
  }

  private updatePlaying(dt: number): void {
    this.time += dt;

    if (this.hitstopTimer > 0) {
      this.hitstopTimer = Math.max(0, this.hitstopTimer - dt);
      this.shakeMag *= Math.pow(0.08, dt);
      return;
    }

    const cfg = this.getLevelConfig(this.level);
    this.levelBlend += (this.level - 1 - this.levelBlend) * Math.min(1, dt * 0.9);

    if (this.bannerTimers.level > 0) {
      this.bannerTimers.level -= dt;
      if (this.bannerTimers.level <= 0) this.levelUpBanner = null;
    }
    if (this.bannerTimers.power > 0) {
      this.bannerTimers.power -= dt;
      if (this.bannerTimers.power <= 0) this.powerUpBanner = null;
    }

    if (this.bird.shield > 0) this.bird.shield = Math.max(0, this.bird.shield - dt);
    if (this.bird.superJump > 0) this.bird.superJump = Math.max(0, this.bird.superJump - dt);
    if (this.bird.superSpeed > 0) this.bird.superSpeed = Math.max(0, this.bird.superSpeed - dt);
    if (this.bird.hitFlash > 0) this.bird.hitFlash = Math.max(0, this.bird.hitFlash - dt * 3.5);

    const drainMult = this.bird.superSpeed > 0 ? 0.25 : 1;
    this.bird.energy = Math.max(0, this.bird.energy - cfg.energyDrainPerSec * drainMult * dt);

    this.bird.wingPhase += dt * (this.bird.vy > 0 ? 18 : 9);
    this.bird.squashX += (1 - this.bird.squashX) * Math.min(1, dt * 11);
    this.bird.squashY += (1 - this.bird.squashY) * Math.min(1, dt * 11);

    let moveInput = 0;
    if (this.keys.left) moveInput -= 1;
    if (this.keys.right) moveInput += 1;
    if (moveInput === 0) moveInput = this.touchMove;

    const maxSpeedX = this.bird.energy < 20 ? 310 : 410;
    if (moveInput !== 0) {
      this.bird.vx += (moveInput * maxSpeedX - this.bird.vx) * Math.min(1, dt * 12);
    } else if (this.pointerActive && this.pointerTargetLaneX !== null) {
      const diff = this.pointerTargetLaneX - this.bird.x;
      const targetVx = Math.max(-maxSpeedX, Math.min(maxSpeedX, diff * 7.2));
      this.bird.vx += (targetVx - this.bird.vx) * Math.min(1, dt * 14);
    } else {
      this.bird.vx *= Math.pow(0.006, dt);
    }

    if (Math.abs(this.bird.vx) > 20) {
      this.bird.facing = this.bird.vx > 0 ? 1 : -1;
    }

    if (this.flapCooldown > 0) this.flapCooldown -= dt;
    if (this.flapBuffer > 0) {
      this.flapBuffer -= dt;
      if (this.flapCooldown <= 0 && this.bird.superSpeed <= 0) {
        const energyFactor = this.bird.energy > 12 ? 1 : 0.62;
        this.bird.vy = Math.max(this.bird.vy + FLAP_VY * 0.6, FLAP_VY * energyFactor);
        this.bird.energy = Math.max(0, this.bird.energy - 5.5);
        this.bird.squashX = 0.84;
        this.bird.squashY = 1.22;
        this.flapCooldown = 0.24;
        this.flapBuffer = 0;
        gameAudio.flap();
        this.spawnCloudPuff(this.bird.x, this.bird.y - 10, '#E0F2FE', 4);
      }
    }

    const prevY = this.bird.y;
    if (this.bird.superSpeed > 0) {
      this.bird.vy = 1180;
    } else {
      this.bird.vy += GRAVITY * dt;
      if (this.bird.vy < MAX_FALL_SPEED) this.bird.vy = MAX_FALL_SPEED;
    }

    this.bird.x += this.bird.vx * dt;
    this.bird.y += this.bird.vy * dt;

    if (this.bird.x < -18) this.bird.x = this.laneWidth + 18;
    if (this.bird.x > this.laneWidth + 18) this.bird.x = -18;

    for (const p of this.platforms) {
      if (p.kind === 'moving' && !p.broken) {
        p.x += p.vx * dt;
        const margin = p.w * 0.5 + 8;
        if (p.x < margin) {
          p.x = margin;
          p.vx = Math.abs(p.vx);
        } else if (p.x > this.laneWidth - margin) {
          p.x = this.laneWidth - margin;
          p.vx = -Math.abs(p.vx);
        }
      }
      if (p.bounceAnim > 0) p.bounceAnim = Math.max(0, p.bounceAnim - dt * 4.5);
    }

    // Bounce collision on clouds / planets
    if (this.bird.vy < 0) {
      const prevFeet = prevY - BIRD_RADIUS;
      const currFeet = this.bird.y - BIRD_RADIUS;
      for (const p of this.platforms) {
        if (p.broken) continue;
        const topY = p.y + p.h;
        const halfW = p.w * 0.5 + 14;
        if (
          Math.abs(this.bird.x - p.x) <= halfW &&
          prevFeet >= topY - 12 &&
          currFeet <= topY + 6
        ) {
          this.bird.y = topY + BIRD_RADIUS;
          const isPlanet = p.kind === 'planet';
          const isSpring = p.hasSpring || p.kind === 'spring';
          const energyMult = this.bird.energy < 15 ? 0.78 : this.bird.energy < 30 ? 0.9 : 1;

          if (isSpring) {
            this.bird.vy = SPRING_BOUNCE_VY * energyMult;
            this.bird.squashX = 1.38;
            this.bird.squashY = 0.68;
            this.shakeMag = Math.max(this.shakeMag, 4.5);
            gameAudio.bounce(true, isPlanet);
            this.spawnCloudPuff(this.bird.x, topY, isPlanet ? '#7DD3FC' : '#6EE7B7', 12);
          } else {
            this.bird.vy = BASE_BOUNCE_VY * energyMult;
            this.bird.squashX = 1.28;
            this.bird.squashY = 0.76;
            gameAudio.bounce(false, isPlanet);
            this.spawnCloudPuff(
              this.bird.x,
              topY,
              isPlanet ? '#C4B5FD' : '#FFFFFF',
              this.save.settings.graphics === 'low' ? 4 : 7
            );
          }
          p.bounceAnim = 1;

          if (p.kind === 'fragile') {
            p.broken = true;
            this.spawnCloudPuff(p.x, p.y + p.h * 0.5, '#FDE68A', 10);
          }
          break;
        }
      }
    }

    // Coin collection
    for (const coin of this.coins) {
      if (coin.collected) continue;
      const dx = this.bird.x - coin.x;
      const dy = this.bird.y - coin.y;
      const dist = Math.hypot(dx, dy);
      if (this.bird.superSpeed > 0 && dist < 170) {
        coin.x += (dx / Math.max(1, dist)) * 520 * dt;
        coin.y += (dy / Math.max(1, dist)) * 520 * dt;
      }
      if (dist < BIRD_RADIUS + 20) {
        coin.collected = true;
        this.pickupCombo = this.comboTimer > 0 ? Math.min(12, this.pickupCombo + 1) : 1;
        this.comboTimer = 2.1;
        const bonus = this.pickupCombo >= 3 ? Math.min(10, this.pickupCombo) : 0;
        this.runCoins += 1;
        this.score += 10 + bonus;
        this.save = { ...this.save, coins: this.save.coins + 1 };
        gameAudio.coin(this.pickupCombo);
        this.spawnSparkles(coin.x, coin.y, '#FACC15', 6);
      }
    }

    // Golden 7-Star Bonus collection!
    for (const st of this.stars) {
      if (st.collected) continue;
      const dx = this.bird.x - st.x;
      const dy = this.bird.y - st.y;
      const dist = Math.hypot(dx, dy);
      if (dist < 140) {
        // Gentle magnetic sparkle pull for juicy collection!
        st.x += (dx / Math.max(1, dist)) * 220 * dt;
        st.y += (dy / Math.max(1, dist)) * 220 * dt;
      }
      if (dist < BIRD_RADIUS + 28) {
        st.collected = true;
        this.score += 50;
        if (!this.bonusUsedThisRun) {
          this.starsCollected = Math.min(STARS_GOAL, this.starsCollected + 1);
        }
        gameAudio.star(this.starsCollected);
        this.spawnSparkles(st.x, st.y, '#FDE047', 12);
        this.emitHud();

        if (!this.bonusUsedThisRun && this.starsCollected >= STARS_GOAL) {
          this.triggerBonusStageUnlock();
          return;
        }
      }
    }

    if (this.comboTimer > 0) {
      this.comboTimer = Math.max(0, this.comboTimer - dt);
      if (this.comboTimer === 0) this.pickupCombo = 0;
    }

    // Candy collection
    for (const candy of this.candies) {
      if (candy.collected) continue;
      const dx = this.bird.x - candy.x;
      const dy = this.bird.y - candy.y;
      const dist = Math.hypot(dx, dy);
      if (this.bird.superSpeed > 0 && dist < 185) {
        candy.x += (dx / Math.max(1, dist)) * 520 * dt;
        candy.y += (dy / Math.max(1, dist)) * 520 * dt;
      }
      if (dist < BIRD_RADIUS + 24) {
        candy.collected = true;
        this.pickupCombo = this.comboTimer > 0 ? Math.min(12, this.pickupCombo + 1) : 1;
        this.comboTimer = 2.4;
        const energyGain = candy.rainbow ? 46 : 24;
        this.bird.energy = Math.min(100, this.bird.energy + energyGain);
        this.score += candy.rainbow ? 45 : 20;

        if (candy.rainbow && candy.powerUp) {
          this.activatePowerUp(candy.powerUp, candy.x, candy.y);
        } else {
          gameAudio.candy(this.pickupCombo);
          this.spawnSparkles(candy.x, candy.y, '#F472B6', 9);
          void CANDY_LABELS[candy.kind];
        }
      }
    }

    // Hazards update & collision
    for (const h of this.hazards) {
      if (h.defeated) continue;
      if (h.telegraph > 0) h.telegraph = Math.max(0, h.telegraph - dt);
      h.x += h.vx * dt;
      if (h.kind === 'meteor') {
        if (h.x > this.laneWidth + 60) h.x = -50;
        else if (h.x < -60) h.x = this.laneWidth + 50;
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

      const dist = Math.hypot(this.bird.x - h.x, this.bird.y - h.y);
      if (dist < BIRD_RADIUS + h.r - 4) {
        if (this.bird.superSpeed > 0 || this.bird.shield > 0) {
          h.defeated = true;
          this.score += 35;
          this.hitstopTimer = 0.045;
          this.shakeMag = Math.max(this.shakeMag, 8);
          gameAudio.shieldBreak();
          this.spawnSparkles(h.x, h.y, '#7DD3FC', 14);
          if (this.bird.superSpeed <= 0) {
            this.bird.shield = Math.max(0, this.bird.shield - 3.5);
          }
        } else if (this.bird.hitFlash <= 0) {
          this.bird.hitFlash = 1;
          this.bird.vy = Math.min(this.bird.vy, -240);
          this.bird.energy = Math.max(0, this.bird.energy - 16);
          this.shakeMag = Math.max(this.shakeMag, 10);
          this.hitstopTimer = 0.04;
          gameAudio.hitHazard();
          this.spawnSparkles(h.x, h.y, '#FCA5A5', 10);
        }
      }
    }

    const targetCamY = this.bird.y - this.height * 0.42;
    if (targetCamY > this.cameraY) {
      this.cameraY += (targetCamY - this.cameraY) * Math.min(1, dt * 8.5);
    }

    const minOceanFloor = this.cameraY - 38;
    if (minOceanFloor > this.oceanY) {
      this.oceanY = minOceanFloor;
    }

    const altitude = Math.max(0, (this.bird.y - this.startY) / PIXELS_PER_METER);
    if (altitude > this.maxAltitude) {
      const gained = altitude - this.maxAltitude;
      this.maxAltitude = altitude;
      this.score += gained * 2.4;
      this.checkLevelProgress();
    }

    this.generateWorldUpTo(this.cameraY + this.height + 900);
    this.cleanupBelow(this.cameraY - 180);

    this.updateParticles(dt);
    this.shakeMag *= Math.pow(0.04, dt);

    if (this.bird.y < this.oceanY - 10) {
      this.triggerOceanGameOver();
    }
  }

  private triggerBonusStageUnlock(): void {
    this.bonusUsedThisRun = true;
    this.stars = [];
    gameAudio.achievement();
    this.showAchievement(
      'Conquista Desbloqueada!',
      'Mergulhador das 7 Estrelas!',
      4.8
    );

    this.savedSkyState = {
      birdX: this.bird.x,
      birdY: this.bird.y,
      cameraY: this.cameraY,
      oceanY: this.oceanY,
    };

    // Place ocean cleanly below bird so the dive animation reaches the water dramatically!
    this.diveStartY = this.bird.y;
    this.diveTargetOceanY = Math.max(this.oceanY, this.bird.y - 440);
    this.oceanY = this.diveTargetOceanY;

    this.bonusPhase = 'diving';
    this.bonusTimer = 0;
    this.bonusDuration = DIVE_DURATION;
    this.gogglesSfxPlayed = false;
    this.bird.vx = 0;
    this.bird.vy = -680;
    this.bird.shield = 0;
    this.bird.superSpeed = 0;
    this.clearInputs();
    this.emitHud();
  }

  private spawnOneSeaMonster(index: number, fromRightEdge: boolean): SceneSeaMonsterState {
    const kind = MONSTER_KINDS[index % MONSTER_KINDS.length];
    const col = index % 2;
    const row = index % 3;
    const maxHp = index >= 40 ? 3 : kind === 'octoblob' || kind === 'puffer' ? 3 : 2;
    return {
      id: this.nextId++,
      x: fromRightEdge
        ? this.laneWidth + 40 + (index % 3) * 18
        : this.laneWidth * (0.64 + col * 0.25) + (Math.random() - 0.5) * 18,
      y: fromRightEdge
        ? -145 + (index % 5) * 72 + (Math.random() - 0.5) * 20
        : -135 + row * 135,
      vx: fromRightEdge
        ? -(52 + (index % 4) * 12)
        : (index % 2 === 0 ? -1 : 1) * (30 + (index % 4) * 8),
      vy: (index % 2 === 0 ? 1 : -1) * (46 + (index % 3) * 18),
      hp: maxHp,
      maxHp,
      kind,
      phase: index * 1.1,
      hitFlash: 0,
      defeated: false,
    };
  }

  private spawnSeaMonstersWave(): void {
    this.monstersTotal = BONUS_MONSTERS_TOTAL;
    this.monstersSpawned = 0;
    this.monstersDefeated = 0;
    this.monsters = [];
    for (let i = 0; i < MAX_CONCURRENT_MONSTERS; i += 1) {
      this.monsters.push(this.spawnOneSeaMonster(this.monstersSpawned++, false));
    }
    this.shots = [];
    this.autoShotTimer = 0.16;
  }

  private fireBubbleShot(manual = false): void {
    if (manual && this.manualShotCooldown > 0) return;
    if (manual) this.manualShotCooldown = 0.12;
    const tier = this.monstersDefeated >= 40 ? 3 : this.monstersDefeated >= 20 ? 2 : 1;
    if (tier === 1) {
      this.shots.push({
        id: this.nextId++,
        x: this.bird.x + 28,
        y: this.bird.y + 4,
        vx: 760,
        vy: 0,
        r: 12,
        life: 1.4,
      });
    } else if (tier === 2) {
      for (const dy of [-12, 16]) {
        this.shots.push({
          id: this.nextId++,
          x: this.bird.x + 28,
          y: this.bird.y + dy,
          vx: 790,
          vy: 0,
          r: 12,
          life: 1.4,
        });
      }
    } else {
      for (const vy of [-105, 0, 105]) {
        this.shots.push({
          id: this.nextId++,
          x: this.bird.x + 28,
          y: this.bird.y + 4,
          vx: 810,
          vy,
          r: 12,
          life: 1.4,
        });
      }
    }
    gameAudio.bubbleShot();
    this.bird.squashX = 1.18;
    this.bird.squashY = 0.86;
  }

  private updateBonusStage(dt: number): void {
    this.time += dt;
    this.bonusTimer += dt;
    this.bird.wingPhase += dt * 15;
    this.bird.squashX += (1 - this.bird.squashX) * Math.min(1, dt * 10);
    this.bird.squashY += (1 - this.bird.squashY) * Math.min(1, dt * 10);
    if (this.bird.hitFlash > 0) this.bird.hitFlash = Math.max(0, this.bird.hitFlash - dt * 3);
    this.shakeMag *= Math.pow(0.05, dt);
    this.updateParticles(dt);

    if (this.bonusPhase === 'diving') {
      const p = Math.min(1, this.bonusTimer / DIVE_DURATION);
      const easeIn = p * p;
      this.bird.y = this.diveStartY + (this.diveTargetOceanY - this.diveStartY) * easeIn;
      this.bird.x += (this.laneWidth * 0.5 - this.bird.x) * Math.min(1, dt * 5);
      this.cameraY = Math.max(this.diveTargetOceanY - 40, this.bird.y - this.height * 0.48);

      // Trailing wind streaks
      if (Math.random() < 0.7) {
        this.particles.push({
          x: this.bird.x + (Math.random() - 0.5) * 26,
          y: this.bird.y + 20,
          vx: (Math.random() - 0.5) * 35,
          vy: 140 + Math.random() * 80,
          size: 5,
          life: 0.35,
          maxLife: 0.35,
          color: '#FFFFFF',
          shape: 'circle',
        });
      }

      if (p >= 1) {
        // HUGE WATER IMPACT!
        this.bonusPhase = 'splash';
        this.bonusTimer = 0;
        this.bonusDuration = SPLASH_DURATION;
        this.shakeMag = 18;
        this.bird.y = this.diveTargetOceanY - 6;
        gameAudio.waterSplashBig();
        for (let i = 0; i < 42; i += 1) {
          const ang = Math.PI * 0.1 + Math.random() * Math.PI * 0.8;
          const spd = 220 + Math.random() * 440;
          this.particles.push({
            x: this.bird.x + (Math.random() - 0.5) * 40,
            y: this.diveTargetOceanY + 12,
            vx: Math.cos(ang) * spd * (Math.random() < 0.5 ? -1 : 1) * 0.65,
            vy: Math.abs(Math.sin(ang)) * spd,
            z: (Math.random() - 0.5) * 2.2,
            size: 6 + Math.random() * 7,
            life: 0.75 + Math.random() * 0.45,
            maxLife: 1.2,
            color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#67E8F9' : '#38BDF8',
            shape: 'drop',
          });
        }
        this.emitHud();
      }
      return;
    }

    if (this.bonusPhase === 'splash') {
      if (this.bonusTimer >= SPLASH_DURATION) {
        this.bonusPhase = 'gearing';
        this.bonusTimer = 0;
        this.bonusDuration = GEARING_DURATION;
        this.bird.x = this.laneWidth * 0.5;
        this.bird.y = 0;
        this.bird.vx = 0;
        this.bird.vy = 0;
        this.bird.facing = 1;
        this.emitHud();
      }
      return;
    }

    if (this.bonusPhase === 'gearing') {
      const p = Math.min(1, this.bonusTimer / GEARING_DURATION);
      this.bird.y = Math.sin(this.time * 4) * 10;
      if (!this.gogglesSfxPlayed && p >= 0.44) {
        this.gogglesSfxPlayed = true;
        gameAudio.gogglesOn();
        this.spawnSparkles(this.bird.x, this.bird.y + 12, '#67E8F9', 14);
      }
      if (p >= 1) {
        this.bonusPhase = 'swimming';
        this.bonusTimer = 0;
        this.bonusDuration = 1;
        this.bird.x = this.laneWidth * 0.22;
        this.bird.y = 0;
        this.bird.energy = Math.max(70, this.bird.energy);
        this.spawnSeaMonstersWave();
        this.emitHud();
      }
      return;
    }

    if (this.bonusPhase === 'swimming') {
      // Smooth 4-way underwater swimming!
      let mx = 0;
      let my = 0;
      if (this.keys.left) mx -= 1;
      if (this.keys.right) mx += 1;
      if (this.keys.up) my += 1;
      if (this.keys.down) my -= 1;
      if (mx === 0) mx = this.touchMove;
      if (my === 0) my = this.touchMoveY;

      const swimSpdX = 320;
      const swimSpdY = 300;
      if (mx !== 0 || my !== 0) {
        this.bird.vx += (mx * swimSpdX - this.bird.vx) * Math.min(1, dt * 10);
        this.bird.vy += (my * swimSpdY - this.bird.vy) * Math.min(1, dt * 10);
      } else if (this.pointerActive && this.pointerTargetLaneX !== null && this.pointerTargetWorldY !== null) {
        const tx = Math.max(36, Math.min(this.laneWidth * 0.65, this.pointerTargetLaneX));
        const ty = Math.max(-175, Math.min(175, this.pointerTargetWorldY));
        this.bird.vx += ((tx - this.bird.x) * 6.5 - this.bird.vx) * Math.min(1, dt * 12);
        this.bird.vy += ((ty - this.bird.y) * 6.5 - this.bird.vy) * Math.min(1, dt * 12);
      } else {
        this.bird.vx *= Math.pow(0.02, dt);
        this.bird.vy *= Math.pow(0.02, dt);
      }

      this.bird.x = Math.max(36, Math.min(this.laneWidth * 0.68, this.bird.x + this.bird.vx * dt));
      this.bird.y = Math.max(-180, Math.min(180, this.bird.y + this.bird.vy * dt));

      // Auto-fire + manual cooldown for bubbly underwater combat
      if (this.manualShotCooldown > 0) this.manualShotCooldown -= dt;
      this.autoShotTimer -= dt;
      if (this.autoShotTimer <= 0) {
        this.autoShotTimer = 0.22;
        this.fireBubbleShot(false);
      }

      // Move bubble shots & check collisions against monsters
      for (let i = this.shots.length - 1; i >= 0; i -= 1) {
        const sh = this.shots[i];
        sh.x += sh.vx * dt;
        sh.y += sh.vy * dt;
        sh.life -= dt;
        if (sh.life <= 0 || sh.x > this.laneWidth + 140) {
          this.shots.splice(i, 1);
          continue;
        }
        let hit = false;
        for (const m of this.monsters) {
          if (m.defeated) continue;
          if (Math.hypot(sh.x - m.x, sh.y - m.y) < 38) {
            hit = true;
            m.hp -= 1;
            m.hitFlash = 1;
            m.x = Math.min(this.laneWidth + 24, m.x + 12);
            this.spawnSparkles(sh.x, sh.y, '#A5F3FC', 6);
            if (m.hp <= 0) {
              m.defeated = true;
              this.monstersDefeated += 1;
              this.score += 40;
              this.runCoins += 2;
              this.save = { ...this.save, coins: this.save.coins + 2 };
              this.bird.energy = Math.min(100, this.bird.energy + 8);
              this.shakeMag = Math.max(this.shakeMag, 7.5);
              gameAudio.monsterDefeat();
              this.spawnRainbowBurst(m.x, m.y);
              if (this.monstersDefeated === 20) {
                gameAudio.powerUp();
                this.showAchievement('Tiro Duplo!', '20/60 monstros derrotados!', 3.0);
              } else if (this.monstersDefeated === 40) {
                gameAudio.powerUp();
                this.showAchievement('Tiro Triplo!', '40/60 monstros derrotados!', 3.0);
              }
            } else {
              gameAudio.monsterHit();
            }
            break;
          }
        }
        if (hit) this.shots.splice(i, 1);
      }

      // Remove defeated monsters and spawn reinforcements until all 60 have entered
      this.monsters = this.monsters.filter((m) => !m.defeated);
      while (
        this.monsters.length < MAX_CONCURRENT_MONSTERS &&
        this.monstersSpawned < this.monstersTotal
      ) {
        this.monsters.push(this.spawnOneSeaMonster(this.monstersSpawned++, true));
      }

      // Move ugly sea monsters
      for (const m of this.monsters) {
        if (m.hitFlash > 0) m.hitFlash = Math.max(0, m.hitFlash - dt * 5);

        m.x += m.vx * dt;
        m.y += m.vy * dt;
        // Gently track player vertically inside the reef
        m.y += Math.sign(this.bird.y - m.y) * 14 * dt;

        const minX = this.laneWidth * 0.44;
        const maxX = this.laneWidth * 0.98;
        if (m.x < minX) {
          m.x = minX;
          m.vx = Math.abs(m.vx);
        } else if (m.x > maxX && m.vx > 0) {
          m.x = maxX;
          m.vx = -Math.abs(m.vx);
        }
        if (m.y < -165) {
          m.y = -165;
          m.vy = Math.abs(m.vy);
        } else if (m.y > 165) {
          m.y = 165;
          m.vy = -Math.abs(m.vy);
        }

        // Touch damage (gentle knockback, bonus never kills player unfairly!)
        if (this.bird.hitFlash <= 0 && Math.hypot(this.bird.x - m.x, this.bird.y - m.y) < 38) {
          this.bird.hitFlash = 1;
          this.bird.energy = Math.max(10, this.bird.energy - 10);
          this.bird.vx = -220;
          this.shakeMag = Math.max(this.shakeMag, 8);
          gameAudio.hitHazard();
          this.spawnSparkles(this.bird.x, this.bird.y, '#FCA5A5', 10);
        }
      }

      if (this.monstersDefeated >= this.monstersTotal) {
        this.bonusPhase = 'victory';
        this.bonusTimer = 0;
        this.bonusDuration = VICTORY_DURATION;
        this.score += 600;
        this.runCoins += 50;
        this.save = { ...this.save, coins: this.save.coins + 50 };
        this.onSave(this.save);
        this.bird.energy = 100;
        this.shakeMag = 10;
        gameAudio.victory();
        this.spawnConfetti(this.bird.x, this.bird.y, 44);
        this.showAchievement(
          'Mares Limpos!',
          '60/60 monstros derrotados! +600 pts',
          4.5
        );
        this.emitHud();
      }
      return;
    }

    if (this.bonusPhase === 'victory') {
      this.bird.y = Math.sin(this.time * 6) * 18;
      if (Math.random() < 0.35) {
        this.spawnSparkles(
          this.bird.x + (Math.random() - 0.5) * 140,
          this.bird.y + (Math.random() - 0.5) * 120,
          '#FDE047',
          4
        );
      }
      if (this.bonusTimer >= VICTORY_DURATION) {
        // Instead of ending immediately, spawn bouncy Starfish + playful kids chase to the surface!
        this.startStarfishEscape();
      }
      return;
    }

    if (
      this.bonusPhase === 'starfishEscape' ||
      this.bonusPhase === 'dinoIsland' ||
      this.bonusPhase === 'snakeIsland' ||
      this.bonusPhase === 'celsiusCavern' ||
      this.bonusPhase === 'alaskaStage' ||
      this.bonusPhase === 'witchSwamp' ||
      this.bonusPhase === 'desertStage' ||
      this.bonusPhase === 'cloudAscent'
    ) {
      this.updateAdventureStage(dt);
      return;
    }

    if (this.bonusPhase === 'ascending') {
      const p = Math.min(1, this.bonusTimer / ASCEND_DURATION);
      const easeOut = 1 - Math.pow(1 - p, 2.2);
      const restore = this.savedSkyState;
      const startY = this.diveTargetOceanY - 70;
      const endY = restore ? restore.birdY + 110 : startY + 460;
      this.bird.y = startY + (endY - startY) * easeOut;
      this.bird.x = this.laneWidth * 0.5 + Math.sin(p * Math.PI * 2) * 18;
      this.bird.facing = Math.cos(p * Math.PI * 2) >= 0 ? 1 : -1;
      this.bird.wingPhase += dt * 18;
      this.bird.vy = 620;
      this.cameraY = Math.max(this.diveTargetOceanY - 30, this.bird.y - this.height * 0.48);

      // Burst through the 3D ocean waves!
      if (!this.exitSplashPlayed && p >= 0.2) {
        this.exitSplashPlayed = true;
        this.shakeMag = 12;
        gameAudio.waterSplashBig();
        for (let i = 0; i < 36; i += 1) {
          const ang = Math.PI * 0.12 + Math.random() * Math.PI * 0.76;
          const spd = 210 + Math.random() * 420;
          this.particles.push({
            x: this.bird.x + (Math.random() - 0.5) * 38,
            y: this.diveTargetOceanY + 10,
            vx: Math.cos(ang) * spd * (Math.random() < 0.5 ? -1 : 1) * 0.65,
            vy: Math.abs(Math.sin(ang)) * spd,
            z: (Math.random() - 0.5) * 1.8,
            size: 6 + Math.random() * 6,
            life: 0.75 + Math.random() * 0.4,
            maxLife: 1.15,
            color: i % 3 === 0 ? '#FFFFFF' : i % 2 === 0 ? '#67E8F9' : '#38BDF8',
            shape: 'drop',
          });
        }
      }

      // Trailing glistening water droplets as bird flies upward
      if (Math.random() < 0.72) {
        this.particles.push({
          x: this.bird.x + (Math.random() - 0.5) * 30,
          y: this.bird.y - 12,
          vx: (Math.random() - 0.5) * 65,
          vy: -140 - Math.random() * 80,
          size: 5 + Math.random() * 4,
          life: 0.48,
          maxLife: 0.48,
          color: Math.random() < 0.45 ? '#FFFFFF' : '#7DD3FC',
          shape: 'drop',
        });
      }

      if (p >= 1) {
        this.bonusPhase = 'drying';
        this.bonusTimer = 0;
        this.bonusDuration = DRY_DURATION;
        this.dryFlapSfxTimer = 0.05;
        this.bird.vx = 0;
        this.bird.vy = 0;
        this.bird.squashX = 1.08;
        this.bird.squashY = 0.94;
        this.emitHud();
      }
      return;
    }

    if (this.bonusPhase === 'drying') {
      const p = Math.min(1, this.bonusTimer / DRY_DURATION);
      // Rapid joyful wing flapping + side-to-side shake to dry off!
      this.bird.wingPhase += dt * 42;
      this.bird.squashX = 1 + Math.sin(this.time * 40) * 0.14;
      this.bird.squashY = 1 - Math.sin(this.time * 40) * 0.12;
      this.bird.facing = Math.sin(this.time * 18) >= 0 ? 1 : -1;
      const baseHoverY = this.savedSkyState ? this.savedSkyState.birdY + 110 : this.bird.y;
      this.bird.y = baseHoverY + Math.sin(this.time * 14) * 10;

      // Play brisk wing-flap SFX cadence
      this.dryFlapSfxTimer -= dt;
      if (this.dryFlapSfxTimer <= 0) {
        this.dryFlapSfxTimer = 0.22;
        gameAudio.flap();
      }

      // Spray sparkling water droplets flying off both wings!
      for (let k = 0; k < 2; k += 1) {
        const side = Math.random() < 0.5 ? -1 : 1;
        this.particles.push({
          x: this.bird.x + side * (16 + Math.random() * 14),
          y: this.bird.y + (Math.random() - 0.5) * 20,
          vx: side * (170 + Math.random() * 210),
          vy: 110 + Math.random() * 160,
          z: (Math.random() - 0.5) * 1.6,
          size: 4.5 + Math.random() * 4.5,
          life: 0.45 + Math.random() * 0.3,
          maxLife: 0.75,
          color: Math.random() < 0.4 ? '#FFFFFF' : '#67E8F9',
          shape: 'drop',
        });
      }

      if (p >= 1) {
        // Fluffy & dry! Launch cheerfully right back into sky play with a shield!
        const restore = this.savedSkyState;
        this.bonusPhase = 'none';
        this.starsCollected = STARS_GOAL;
        this.stars = [];
        this.monsters = [];
        this.monstersTotal = 0;
        this.monstersSpawned = 0;
        this.monstersDefeated = 0;
        this.shots = [];
        if (restore) {
          this.bird.x = restore.birdX;
          this.bird.y = restore.birdY + 100;
          this.cameraY = restore.cameraY;
          this.oceanY = restore.oceanY;
        }
        this.bird.vx = 0;
        this.bird.vy = BASE_BOUNCE_VY * 1.25;
        this.bird.shield = 9;
        this.bird.energy = 100;
        this.savedSkyState = null;
        this.spawnRainbowBurst(this.bird.x, this.bird.y);
        this.emitHud();
      }
    }
  }

  private showAchievement(title: string, subtitle: string, seconds: number): void {
    this.achievementToast = {
      title,
      subtitle,
      key: this.bannerCounter++,
    };
    this.achievementTimer = seconds;
  }

  private activatePowerUp(type: PowerUpType, x: number, y: number): void {
    const meta = POWERUP_META[type];
    gameAudio.powerUp();
    this.hitstopTimer = 0.035;
    this.shakeMag = Math.max(this.shakeMag, 5);
    this.spawnRainbowBurst(x, y);

    if (type === 'shield') {
      this.bird.shield = meta.duration;
    } else if (type === 'superJump') {
      this.bird.superJump = meta.duration;
      this.bird.vy = Math.max(this.bird.vy, SUPER_JUMP_VY);
      this.bird.squashX = 0.72;
      this.bird.squashY = 1.42;
    } else {
      this.bird.superSpeed = meta.duration;
    }

    this.powerUpBanner = { label: meta.label, color: meta.color, key: this.bannerCounter++ };
    this.bannerTimers.power = 2.1;
  }

  private checkLevelProgress(): void {
    const cfg = this.getLevelConfig(this.level);
    const levelAlt = this.maxAltitude - this.levelStartAltitude;
    if (levelAlt >= cfg.altitudeGoal) {
      this.level += 1;
      this.levelStartAltitude = this.maxAltitude;
      const nextCfg = this.getLevelConfig(this.level);
      if (this.level > this.save.highestLevel) {
        this.save = { ...this.save, highestLevel: this.level };
        this.onSave(this.save);
      }
      gameAudio.setMood(nextCfg.musicMood);
      if (this.level === 20) {
        gameAudio.victory();
        this.spawnConfetti(this.bird.x, this.bird.y + 40, 36);
      } else {
        gameAudio.levelUp();
        this.spawnConfetti(this.bird.x, this.bird.y + 40, 22);
      }
      this.levelUpBanner = {
        level: this.level,
        name: nextCfg.name,
        zone: nextCfg.zoneLabel,
        key: this.bannerCounter++,
      };
      this.bannerTimers.level = 2.6;
    }
  }

  private triggerOceanGameOver(): void {
    this.defeatReason = 'ocean';
    this.splashTime = 0.8;
    this.shakeMag = 14;
    gameAudio.splash();
    for (let i = 0; i < 28; i += 1) {
      const ang = Math.PI * 0.15 + Math.random() * Math.PI * 0.7;
      const speed = 220 + Math.random() * 420;
      this.particles.push({
        x: this.bird.x + (Math.random() - 0.5) * 28,
        y: this.oceanY + 6,
        vx: Math.cos(ang) * speed * (Math.random() < 0.5 ? -1 : 1) * 0.55,
        vy: Math.sin(ang) * speed,
        size: 5 + Math.random() * 5,
        life: 0.7 + Math.random() * 0.55,
        maxLife: 1.25,
        color: i % 3 === 0 ? '#FFFFFF' : '#7DD3FC',
        shape: 'drop',
      });
    }
    this.finalizeRunSave();
    this.mode = 'GAME_OVER';
    this.emitHud();
  }

  private finalizeRunSave(): void {
    const finalScore = Math.floor(this.score);
    if (finalScore > this.save.highScore) this.newRecord = true;
    this.save = {
      ...this.save,
      highScore: Math.max(this.save.highScore, finalScore),
      highestLevel: Math.max(this.save.highestLevel, this.level),
    };
    this.onSave(this.save);
  }

  private generateWorldUpTo(targetY: number): void {
    while (this.highestSpawnedY < targetY) {
      const approxAlt = Math.max(0, (this.highestSpawnedY - this.startY) / PIXELS_PER_METER);
      const predictedLevel = this.estimateLevelAtAltitude(approxAlt);
      const cfg = this.getLevelConfig(predictedLevel);

      const gap = cfg.gapMin + Math.random() * (cfg.gapMax - cfg.gapMin);
      const y = this.highestSpawnedY + gap;

      const w = cfg.usePlanets
        ? 86 + Math.random() * 34
        : 92 + Math.random() * 36;
      const h = cfg.usePlanets ? 34 : 28;
      const margin = w * 0.5 + 14;
      const x = margin + Math.random() * Math.max(10, this.laneWidth - margin * 2);

      let kind: PlatformKind = cfg.usePlanets ? 'planet' : 'cloud';
      let hasSpring = false;
      const roll = Math.random();
      if (!cfg.usePlanets) {
        if (roll < cfg.springChance) {
          kind = 'spring';
          hasSpring = true;
        } else if (roll < cfg.springChance + cfg.movingChance) {
          kind = 'moving';
        } else if (roll < cfg.springChance + cfg.movingChance + cfg.fragileChance) {
          kind = 'fragile';
        }
      } else {
        if (roll < cfg.springChance) hasSpring = true;
      }

      const planetVariant = PLANET_VARIANTS[(this.nextId + predictedLevel) % PLANET_VARIANTS.length];
      const movingVx = kind === 'moving' ? (Math.random() < 0.5 ? -1 : 1) * (58 + predictedLevel * 4.5) : 0;

      this.platforms.push({
        id: this.nextId++,
        x,
        baseX: x,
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

      this.platformsSinceStar += 1;
      const uncollectedAhead = this.stars.filter((st) => !st.collected && st.y > this.cameraY).length;
      if (!this.bonusUsedThisRun && this.platformsSinceStar >= 3 && (uncollectedAhead < 2 || Math.random() < 0.45)) {
        this.platformsSinceStar = 0;
        const sx = Math.max(42, Math.min(this.laneWidth - 42, x + (Math.random() - 0.5) * 90));
        this.stars.push({
          id: this.nextId++,
          x: sx,
          y: y + h + 48,
          phase: Math.random() * Math.PI * 2,
          collected: false,
        });
      } else if (Math.random() < cfg.candyChance) {
        const candyKind = CANDY_KINDS[Math.floor(Math.random() * CANDY_KINDS.length)];
        const rainbow = Math.random() < cfg.rainbowCandyChance;
        const powerUp = rainbow
          ? POWERUP_TYPES[Math.floor(Math.random() * POWERUP_TYPES.length)]
          : undefined;
        this.candies.push({
          id: this.nextId++,
          x,
          y: y + h + 38,
          kind: candyKind,
          rainbow,
          powerUp,
          phase: Math.random() * Math.PI * 2,
          collected: false,
        });
      } else if (Math.random() < cfg.coinChance) {
        const count = Math.random() < 0.45 ? 3 : 1;
        for (let i = 0; i < count; i += 1) {
          const cx = x + (i - (count - 1) / 2) * 28;
          const cy = y + h + 34 + (count === 3 && i === 1 ? 14 : 0);
          if (cx > 22 && cx < this.laneWidth - 22) {
            this.coins.push({
              id: this.nextId++,
              x: cx,
              y: cy,
              phase: i * 0.6,
              collected: false,
            });
          }
        }
      }

      if (y > 420 && Math.random() < cfg.hazardChance) {
        const hazardKind: SimHazard['kind'] = cfg.usePlanets
          ? 'meteor'
          : Math.random() < 0.52
            ? 'stormCloud'
            : 'grumpyBird';
        const dir = Math.random() < 0.5 ? 1 : -1;
        const hx = Math.max(40, Math.min(this.laneWidth - 40, this.laneWidth - x));
        const speed = hazardKind === 'meteor' ? 115 + predictedLevel * 5 : 46 + predictedLevel * 2.5;
        this.hazards.push({
          id: this.nextId++,
          x: hx,
          y: y + gap * 0.52,
          r: hazardKind === 'stormCloud' ? 22 : hazardKind === 'meteor' ? 18 : 17,
          kind: hazardKind,
          dir,
          vx: dir * speed,
          minX: 36,
          maxX: this.laneWidth - 36,
          phase: Math.random() * Math.PI * 2,
          telegraph: 0.4,
          defeated: false,
        });
      }

      this.highestSpawnedY = y;
    }
  }

  private estimateLevelAtAltitude(alt: number): number {
    let rem = alt - this.levelStartAltitude;
    let lvl = this.level;
    for (let guard = 0; guard < 12; guard += 1) {
      const goal = this.getLevelConfig(lvl).altitudeGoal;
      if (rem >= goal) {
        rem -= goal;
        lvl += 1;
      } else {
        break;
      }
    }
    return lvl;
  }

  private cleanupBelow(minY: number): void {
    this.platforms = this.platforms.filter((p) => p.y > minY && !p.broken);
    this.candies = this.candies.filter((c) => c.y > minY && !c.collected);
    this.coins = this.coins.filter((c) => c.y > minY && !c.collected);
    this.stars = this.stars.filter((st) => st.y > minY && !st.collected);
    this.hazards = this.hazards.filter((h) => h.y > minY && !h.defeated);
  }

  private spawnCloudPuff(x: number, y: number, color: string, count: number): void {
    const cap = this.save.settings.graphics === 'low' ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < cap; i += 1) {
      const ang = Math.PI + (Math.random() - 0.5) * Math.PI;
      const spd = 45 + Math.random() * 120;
      this.particles.push({
        x: x + (Math.random() - 0.5) * 28,
        y: y + Math.random() * 6,
        vx: Math.cos(ang) * spd,
        vy: Math.abs(Math.sin(ang)) * spd * 0.65,
        size: 5 + Math.random() * 6,
        life: 0.38 + Math.random() * 0.25,
        maxLife: 0.63,
        color,
        shape: 'circle',
      });
    }
  }

  private spawnSparkles(x: number, y: number, color: string, count: number): void {
    const cap = this.save.settings.graphics === 'low' ? Math.ceil(count * 0.5) : count;
    for (let i = 0; i < cap; i += 1) {
      const ang = (Math.PI * 2 * i) / cap + Math.random() * 0.4;
      const spd = 70 + Math.random() * 160;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 5 + Math.random() * 4,
        life: 0.45 + Math.random() * 0.25,
        maxLife: 0.7,
        color,
        shape: i % 2 === 0 ? 'star' : 'circle',
      });
    }
  }

  private spawnRainbowBurst(x: number, y: number): void {
    const colors = ['#FF4D6D', '#FFD166', '#06D6A0', '#38BDF8', '#A78BFA', '#F472B6'];
    for (let i = 0; i < 18; i += 1) {
      const ang = (Math.PI * 2 * i) / 18;
      const spd = 110 + Math.random() * 190;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        size: 6 + Math.random() * 4,
        life: 0.65 + Math.random() * 0.3,
        maxLife: 0.95,
        color: colors[i % colors.length],
        shape: i % 2 === 0 ? 'star' : 'confetti',
      });
    }
  }

  private spawnConfetti(x: number, y: number, count: number): void {
    const colors = ['#FACC15', '#38BDF8', '#F472B6', '#34D399', '#A78BFA', '#FB923C'];
    for (let i = 0; i < count; i += 1) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 90 + Math.random() * 260;
      this.particles.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.abs(Math.sin(ang)) * spd + 140,
        size: 6 + Math.random() * 4,
        life: 1.1 + Math.random() * 0.6,
        maxLife: 1.7,
        color: colors[i % colors.length],
        shape: 'confetti',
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
      if (pt.shape === 'drop' || pt.shape === 'confetti') {
        pt.vy -= 520 * dt;
      } else {
        pt.vx *= Math.pow(0.25, dt);
        pt.vy *= Math.pow(0.25, dt);
      }
    }
  }

  private startStarfishEscape(): void {
    this.monsters = [];
    this.shots = [];
    this.bonusPhase = 'starfishEscape';
    this.bonusTimer = 0;
    this.bonusDuration = 1;
    this.advLives = MAX_BONUS_LIVES;
    this.advBrokenStars = 0;
    this.advMaps = 0;
    this.advRobotsUnlocked = 0;
    this.advCheckpoint = 0;
    this.advScrollY = 0;
    this.advProgress = 0;
    this.advGoal = 1700;
    this.advStageLabel = 'Fuga das Estrelas-do-Mar';
    this.advIsHiding = false;
    this.advOnVine = false;
    this.advRobots = [];
    this.advEntities = [];
    this.bird.x = this.laneWidth * 0.5;
    this.bird.y = -70;
    this.bird.vx = 0;
    this.bird.vy = 620;
    this.advRespawnY = -60;

    // Bouncy Starfish pads + Broken Starfish + Maps
    const w = this.laneWidth;
    for (let i = 0; i < 6; i += 1) {
      this.advEntities.push({
        id: this.nextId++,
        kind: 'starfish',
        x: w * (0.2 + (i % 3) * 0.3),
        y: -150 + i * 74,
        vx: 0,
        vy: 0,
        phase: i * 0.9,
      });
    }
    this.advEntities.push(
      { id: this.nextId++, kind: 'brokenStar', x: w * 0.32, y: 40, vx: 0, vy: 0, phase: 0.4 },
      { id: this.nextId++, kind: 'map', x: w * 0.68, y: 120, vx: 0, vy: 0, phase: 1.2 },
      { id: this.nextId++, kind: 'giantSquid', x: w * 0.8, y: 80, vx: -58, vy: 34, phase: 0.5, dir: -1 },
      { id: this.nextId++, kind: 'babySquid', x: w * 0.2, y: 110, vx: 68, vy: -32, phase: 1.7, dir: 1 },
      { id: this.nextId++, kind: 'miniMonster', x: w * 0.5, y: -15, vx: 82, vy: 0, phase: 0.3, color: '#38BDF8' },
      { id: this.nextId++, kind: 'miniMonster', x: w * 0.25, y: 65, vx: -72, vy: 0, phase: 1.4, color: '#FB7185' },
      { id: this.nextId++, kind: 'squidTentacle', x: w * 0.24, y: -235, vx: 0, vy: 0, phase: 0.1 },
      { id: this.nextId++, kind: 'squidTentacle', x: w * 0.76, y: -235, vx: 0, vy: 0, phase: 1.8 }
    );

    gameAudio.setMood('chase');
    this.showAchievement('Pule nas Estrelas-do-Mar!', 'Fuja da Lula Gigante e suba até a Ilha!', 3.8);
    this.emitHud();
  }

  /** Launch directly into any giant 3D island (skipping the sky/clouds/candy levels!) */
  public startGiantIsland(
    island: 'dinoIsland' | 'snakeIsland' | 'celsiusCavern' | 'alaskaStage' | 'witchSwamp' | 'desertStage'
  ): void {
    gameAudio.unlock();
    gameAudio.click();
    this.mode = 'PLAYING';
    this.bonusUsedThisRun = true;
    this.advLives = MAX_BONUS_LIVES;
    this.advBrokenStars = 0;
    this.advMaps = 0;
    this.advRobots = [];
    this.advPuzzle = null;
    this.celsiusChat = null;
    this.score = 0;
    this.runCoins = 0;
    this.newRecord = false;
    this.defeatReason = null;
    this.levelUpBanner = null;
    this.powerUpBanner = null;
    this.shakeMag = 0;
    this.hitstopTimer = 0;
    this.bird.energy = 100;
    this.platforms = [];
    this.candies = [];
    this.coins = [];
    this.stars = [];
    this.hazards = [];
    this.monsters = [];
    this.shots = [];

    if (island === 'dinoIsland') this.startDinoIsland();
    else if (island === 'snakeIsland') this.startSnakeIsland();
    else if (island === 'celsiusCavern') this.startCelsiusCavern();
    else if (island === 'alaskaStage') this.startAlaskaStage();
    else if (island === 'witchSwamp') this.startWitchSwamp();
    else this.startDesertStage();
    this.emitHud();
  }

  /** Spawn dense 3D forest trees, high hanging cipós right above trees, and 4 hidden clue papers */
  private buildForestCanopyAndPapers(
    seq: number[],
    treeXs: number[],
    paperCoords: Array<[number, number]>
  ): SimAdvEntity[] {
    const w = this.laneWidth;
    const out: SimAdvEntity[] = [];
    treeXs.forEach((xr, i) => {
      out.push({
        id: this.nextId++,
        kind: 'tree',
        x: w * xr,
        y: -245,
        vx: 0,
        vy: 0,
        phase: i * 0.45,
      });
      // Hanging cipó (vine) right ABOVE every tree so players can climb straight up into the canopy & beyond!
      out.push({
        id: this.nextId++,
        kind: 'vine',
        x: w * Math.min(0.92, xr + (i % 2 === 0 ? 0.05 : -0.04)),
        y: i % 2 === 0 ? 155 : 215,
        vx: 0,
        vy: 0,
        phase: i * 0.65,
      });
    });
    // 4 hidden clue papers (high up near treetops & cipós!)
    seq.forEach((digit, idx) => {
      const [px, py] = paperCoords[idx] ?? [0.2 + idx * 0.2, 60];
      out.push({
        id: this.nextId++,
        kind: 'cluePaper',
        x: w * px,
        y: py,
        vx: 0,
        vy: 0,
        phase: idx * 0.9,
        clueDigit: digit,
        clueIndex: idx,
      });
    });
    return out;
  }

  private resetCluePapers(goal: number): void {
    this.advCluePapersFound = 0;
    this.advCluePapersGoal = goal;
    this.advFoundMask = Array.from({ length: goal }, () => false);
    this.advPuzzle = null;
    this.advPuzzleCooldown = 0;
  }

  private startDinoIsland(): void {
    this.bonusPhase = 'dinoIsland';
    this.bonusTimer = 0;
    this.advScrollY = 0;
    this.advProgress = 0;
    this.advGoal = 19;
    this.advStageLabel = 'Ilha Gigante dos Dinossauros e Lilian';
    this.advIsHiding = false;
    this.advOnVine = false;
    this.advCheckpoint = 1;
    this.advRespawnY = -80;
    this.bird.x = this.laneWidth * 0.14;
    this.bird.y = -110;
    this.bird.vx = 0;
    this.bird.vy = 0;
    const seq = [3, 1, 4, 2];
    this.resetCluePapers(seq.length);

    const w = this.laneWidth;
    this.advEntities = [
      { id: this.nextId++, kind: 'checkpoint', x: w * 0.12, y: -230, vx: 0, vy: 0, active: true },
      // Dense towering 3D forest with cipós right above the trees + 4 hidden clue papers!
      ...this.buildForestCanopyAndPapers(
        seq,
        [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.9],
        [
          [0.2, 85],
          [0.39, 175],
          [0.64, 105],
          [0.84, 190],
        ]
      ),
      // Multiple T-Rexes, baby dinos & giant birds!
      { id: this.nextId++, kind: 'trex', x: w * 0.62, y: -215, vx: -72, vy: 0, dir: -1, phase: 0.1 },
      { id: this.nextId++, kind: 'trex', x: w * 0.86, y: -215, vx: -62, vy: 0, dir: -1, phase: 1.8 },
      { id: this.nextId++, kind: 'babyDino', x: w * 0.36, y: -215, vx: 82, vy: 0, dir: 1, phase: 0.7 },
      { id: this.nextId++, kind: 'babyDino', x: w * 0.52, y: -215, vx: -76, vy: 0, dir: -1, phase: 1.4 },
      { id: this.nextId++, kind: 'babyDino', x: w * 0.74, y: -215, vx: 70, vy: 0, dir: 1, phase: 2.2 },
      { id: this.nextId++, kind: 'giantBird', x: w * 0.85, y: 40, vx: -105, vy: 0, dir: -1, phase: 0.8 },
      { id: this.nextId++, kind: 'giantBird', x: w * 0.3, y: 80, vx: 95, vy: 0, dir: 1, phase: 1.9 },
      { id: this.nextId++, kind: 'squidTentacle', x: w * 0.44, y: -280, vx: 0, vy: 0, phase: 0.6 },
      { id: this.nextId++, kind: 'squidTentacle', x: w * 0.72, y: -280, vx: 0, vy: 0, phase: 2.0 },
      {
        id: this.nextId++,
        kind: 'safe',
        x: w * 0.52,
        y: -230,
        vx: 0,
        vy: 0,
        active: false,
        color: '#38BDF8',
        safeRobotName: 'Robô Turbo',
        safeRobotColor: '#38BDF8',
        puzzleSeq: seq,
      },
      { id: this.nextId++, kind: 'brokenStar', x: w * 0.4, y: -10, vx: 0, vy: 0, phase: 0.9 },
      { id: this.nextId++, kind: 'map', x: w * 0.64, y: -35, vx: 0, vy: 0, phase: 1.9 },
      { id: this.nextId++, kind: 'portal', x: w * 0.92, y: -180, vx: 0, vy: 0, phase: 0 },
    ];

    gameAudio.setMood('jungle');
    this.showAchievement('Ilha Gigante dos Dinossauros e Lilian!', 'Muitos T-Rexes, árvores gigantes e cipós!', 4.2);
    this.emitHud();
  }

  private startSnakeIsland(): void {
    this.bonusPhase = 'snakeIsland';
    this.bonusTimer = 0;
    this.advScrollY = 0;
    this.advProgress = 0;
    this.advGoal = 19;
    this.advStageLabel = 'Ilha Gigante das Cobras e Boitatá';
    this.advIsHiding = false;
    this.advOnVine = false;
    this.advCheckpoint = 2;
    this.advRespawnY = -80;
    this.bird.x = this.laneWidth * 0.14;
    this.bird.y = -110;
    this.bird.vx = 0;
    this.bird.vy = 0;

    const w = this.laneWidth;
    const seq = [2, 4, 1, 3];
    this.resetCluePapers(seq.length);
    this.advEntities = [
      { id: this.nextId++, kind: 'checkpoint', x: w * 0.12, y: -230, vx: 0, vy: 0, active: true },
      ...this.buildForestCanopyAndPapers(
        seq,
        [0.08, 0.22, 0.36, 0.5, 0.64, 0.78, 0.9],
        [
          [0.16, 150],
          [0.36, 95],
          [0.58, 185],
          [0.82, 115],
        ]
      ),
      { id: this.nextId++, kind: 'boitata', x: w * 0.65, y: -195, vx: -86, vy: 0, dir: -1, phase: 0.4 },
      { id: this.nextId++, kind: 'boitata', x: w * 0.36, y: -185, vx: 80, vy: 0, dir: 1, phase: 1.7 },
      { id: this.nextId++, kind: 'giantSnake', x: w * 0.42, y: -215, vx: 94, vy: 0, dir: 1, phase: 1.5 },
      { id: this.nextId++, kind: 'giantSnake', x: w * 0.76, y: -215, vx: -88, vy: 0, dir: -1, phase: 0.3 },
      { id: this.nextId++, kind: 'trex', x: w * 0.56, y: -215, vx: -64, vy: 0, dir: -1, phase: 0.9 },
      { id: this.nextId++, kind: 'giantBird', x: w * 0.85, y: 50, vx: -115, vy: 0, dir: -1, phase: 0.2 },
      { id: this.nextId++, kind: 'giantBird', x: w * 0.28, y: 75, vx: 96, vy: 0, dir: 1, phase: 1.4 },
      { id: this.nextId++, kind: 'squidTentacle', x: w * 0.44, y: -280, vx: 0, vy: 0, phase: 0.4 },
      { id: this.nextId++, kind: 'squidTentacle', x: w * 0.78, y: -280, vx: 0, vy: 0, phase: 2.0 },
      {
        id: this.nextId++,
        kind: 'safe',
        x: w * 0.62,
        y: -230,
        vx: 0,
        vy: 0,
        active: false,
        color: '#F59E0B',
        safeRobotName: 'Robô Guardião',
        safeRobotColor: '#F59E0B',
        puzzleSeq: seq,
      },
      { id: this.nextId++, kind: 'brokenStar', x: w * 0.48, y: -20, vx: 0, vy: 0, phase: 0.8 },
      { id: this.nextId++, kind: 'map', x: w * 0.72, y: -10, vx: 0, vy: 0, phase: 1.6 },
      { id: this.nextId++, kind: 'portal', x: w * 0.92, y: -180, vx: 0, vy: 0, phase: 0 },
    ];

    gameAudio.setMood('jungle');
    this.showAchievement('Ilha Gigante do Boitatá!', 'Árvores enormes, cipós, cobras gigantes e T-Rex!', 4.2);
    this.emitHud();
  }

  private startCelsiusCavern(): void {
    this.bonusPhase = 'celsiusCavern';
    this.bonusTimer = 0;
    this.advProgress = 0;
    this.advGoal = 19;
    this.advStageLabel = 'Caverna Gigante do Celsius e Gansos';
    this.advCheckpoint = 3;
    this.advRespawnY = -80;
    this.celsiusJoined = false;
    this.celsiusScareTriggered = false;
    this.celsiusChat = null;
    this.bird.x = this.laneWidth * 0.14;
    this.bird.y = -110;
    const w = this.laneWidth;
    const seq = [4, 2, 3, 1];
    this.resetCluePapers(seq.length);
    this.advEntities = [
      { id: this.nextId++, kind: 'checkpoint', x: w * 0.12, y: -230, vx: 0, vy: 0, active: true },
      ...this.buildForestCanopyAndPapers(
        seq,
        [0.08, 0.24, 0.4, 0.56, 0.72, 0.86],
        [
          [0.14, 105],
          [0.36, 175],
          [0.62, 165],
          [0.84, 95],
        ]
      ),
      { id: this.nextId++, kind: 'caveArch', x: w * 0.65, y: -220, vx: 0, vy: 0 },
      { id: this.nextId++, kind: 'hunterKid', x: w * 0.38, y: -220, vx: -62, vy: 0, dir: -1, phase: 0.2 },
      { id: this.nextId++, kind: 'hunterKid', x: w * 0.6, y: -220, vx: 58, vy: 0, dir: 1, phase: 1.1 },
      { id: this.nextId++, kind: 'hunterKid', x: w * 0.8, y: -220, vx: -54, vy: 0, dir: -1, phase: 2.0 },
      { id: this.nextId++, kind: 'giantGoose', x: w * 0.46, y: -155, vx: 82, vy: 0, dir: 1, phase: 0.3 },
      { id: this.nextId++, kind: 'giantGoose', x: w * 0.72, y: -90, vx: -76, vy: 0, dir: -1, phase: 1.2 },
      { id: this.nextId++, kind: 'giantGoose', x: w * 0.58, y: -35, vx: 70, vy: 0, dir: 1, phase: 2.1 },
      { id: this.nextId++, kind: 'celsius', x: w * 0.6, y: -195, vx: 0, vy: 0, dir: -1, phase: 0.4 },
      {
        id: this.nextId++,
        kind: 'safe',
        x: w * 0.32,
        y: -230,
        vx: 0,
        vy: 0,
        active: false,
        color: '#FB923C',
        safeRobotName: 'Robô Brasa',
        safeRobotColor: '#FB923C',
        puzzleSeq: seq,
      },
      { id: this.nextId++, kind: 'portal', x: w * 0.92, y: -180, vx: 0, vy: 0 },
    ];
    gameAudio.setMood('jungle');
    gameAudio.gooseHonk();
    this.showAchievement('Caverna Gigante do Celsius!', 'Árvores enormes, cipós, gansos e a raposa Celsius!', 4.2);
    this.emitHud();
  }

  private startAlaskaStage(): void {
    this.bonusPhase = 'alaskaStage';
    this.bonusTimer = 0;
    this.advProgress = 0;
    this.advGoal = 19;
    this.advStageLabel = 'Alasca Gigante (Gelo e Árvores)';
    this.advCheckpoint = 4;
    this.advRespawnY = -80;
    this.advIceCubes = 0;
    this.advSnowmanBuilt = false;
    this.bird.x = this.laneWidth * 0.14;
    this.bird.y = -110;
    const w = this.laneWidth;
    const seq = [1, 4, 2, 3];
    this.resetCluePapers(seq.length);
    this.advEntities = [
      { id: this.nextId++, kind: 'checkpoint', x: w * 0.12, y: -230, vx: 0, vy: 0, active: true },
      ...this.buildForestCanopyAndPapers(
        seq,
        [0.1, 0.25, 0.42, 0.58, 0.74, 0.88],
        [
          [0.18, 130],
          [0.42, 185],
          [0.64, 110],
          [0.86, 175],
        ]
      ),
      { id: this.nextId++, kind: 'iceCube', x: w * 0.3, y: -115, vx: 0, vy: 0, phase: 0.2 },
      { id: this.nextId++, kind: 'iceCube', x: w * 0.48, y: -55, vx: 0, vy: 0, phase: 0.9 },
      { id: this.nextId++, kind: 'iceCube', x: w * 0.66, y: -115, vx: 0, vy: 0, phase: 1.5 },
      { id: this.nextId++, kind: 'iceCube', x: w * 0.78, y: -60, vx: 0, vy: 0, phase: 2.1 },
      { id: this.nextId++, kind: 'polarBear', x: w * 0.42, y: -215, vx: -68, vy: 0, dir: -1, phase: 0.3 },
      { id: this.nextId++, kind: 'polarBear', x: w * 0.68, y: -215, vx: 62, vy: 0, dir: 1, phase: 1.3 },
      { id: this.nextId++, kind: 'polarBear', x: w * 0.82, y: -215, vx: -58, vy: 0, dir: -1, phase: 2.1 },
      { id: this.nextId++, kind: 'frozenCaveman', x: w * 0.56, y: -215, vx: 32, vy: 0, dir: -1, phase: 0.8 },
      { id: this.nextId++, kind: 'frozenCaveman', x: w * 0.76, y: -215, vx: -34, vy: 0, dir: 1, phase: 1.8 },
      {
        id: this.nextId++,
        kind: 'safe',
        x: w * 0.36,
        y: -230,
        vx: 0,
        vy: 0,
        active: false,
        color: '#67E8F9',
        safeRobotName: 'Robô Nevasca',
        safeRobotColor: '#67E8F9',
        puzzleSeq: seq,
      },
      { id: this.nextId++, kind: 'portal', x: w * 0.92, y: -180, vx: 0, vy: 0 },
    ];
    gameAudio.setMood('ice');
    this.showAchievement('Alasca Gigante!', 'Pegue 4 cubos de gelo para montar o Boneco de Neve vivo!', 4.2);
    this.emitHud();
  }

  private startWitchSwamp(): void {
    this.bonusPhase = 'witchSwamp';
    this.bonusTimer = 0;
    this.advProgress = 0;
    this.advGoal = 19;
    this.advStageLabel = 'Pântano Gigante e Casa da Bruxa';
    this.advCheckpoint = 5;
    this.advRespawnY = -80;
    this.advHasWitchRemote = false;
    this.advGateFound = false;
    this.advGateOpened = false;
    this.bird.x = this.laneWidth * 0.14;
    this.bird.y = -110;
    const w = this.laneWidth;
    const seq = [3, 4, 2, 1];
    this.resetCluePapers(seq.length);
    this.advEntities = [
      { id: this.nextId++, kind: 'checkpoint', x: w * 0.12, y: -230, vx: 0, vy: 0, active: true },
      ...this.buildForestCanopyAndPapers(
        seq,
        [0.08, 0.22, 0.36, 0.58, 0.72, 0.88],
        [
          [0.14, 155],
          [0.34, 95],
          [0.64, 185],
          [0.84, 115],
        ]
      ),
      { id: this.nextId++, kind: 'witchHouse', x: w * 0.48, y: -230, vx: 0, vy: 0 },
      { id: this.nextId++, kind: 'witchRemote', x: w * 0.48, y: -70, vx: 0, vy: 0, phase: 0.4 },
      { id: this.nextId++, kind: 'alligator', x: w * 0.32, y: -220, vx: 72, vy: 0, dir: 1, phase: 0.2 },
      { id: this.nextId++, kind: 'alligator', x: w * 0.58, y: -220, vx: -66, vy: 0, dir: -1, phase: 1.1 },
      { id: this.nextId++, kind: 'alligator', x: w * 0.78, y: -220, vx: 68, vy: 0, dir: 1, phase: 1.9 },
      { id: this.nextId++, kind: 'kidWitch', x: w * 0.78, y: 10, vx: -86, vy: 0, dir: -1, phase: 0.7 },
      { id: this.nextId++, kind: 'kidWitch', x: w * 0.36, y: 45, vx: 76, vy: 0, dir: 1, phase: 1.8 },
      {
        id: this.nextId++,
        kind: 'safe',
        x: w * 0.26,
        y: -230,
        vx: 0,
        vy: 0,
        active: false,
        color: '#C084FC',
        safeRobotName: 'Robô Faísca',
        safeRobotColor: '#C084FC',
        puzzleSeq: seq,
      },
      { id: this.nextId++, kind: 'hiddenGate', x: w * 0.9, y: -210, vx: 0, vy: 0, revealed: false, active: false },
    ];
    gameAudio.setMood('swamp');
    this.showAchievement('Pântano Gigante da Bruxa!', 'Pegue o controle remoto e encontre o portão escondido!', 4.4);
    this.emitHud();
  }

  private startDesertStage(): void {
    this.bonusPhase = 'desertStage';
    this.bonusTimer = 0;
    this.advProgress = 0;
    this.advGoal = 16;
    this.advStageLabel = 'Deserto Gigante Dourado 3D';
    this.advCheckpoint = 6;
    this.advRespawnY = -80;
    this.bird.x = this.laneWidth * 0.14;
    this.bird.y = -110;
    const w = this.laneWidth;
    const seq = [4, 1, 3, 2];
    this.resetCluePapers(seq.length);
    this.advEntities = [
      { id: this.nextId++, kind: 'checkpoint', x: w * 0.12, y: -230, vx: 0, vy: 0, active: true },
      ...this.buildForestCanopyAndPapers(
        seq,
        [0.14, 0.32, 0.52, 0.7, 0.86],
        [
          [0.18, 120],
          [0.44, 175],
          [0.66, 105],
          [0.84, 185],
        ]
      ),
      { id: this.nextId++, kind: 'cactus', x: w * 0.32, y: -230, vx: 0, vy: 0 },
      { id: this.nextId++, kind: 'cactus', x: w * 0.46, y: -230, vx: 0, vy: 0 },
      { id: this.nextId++, kind: 'cactus', x: w * 0.62, y: -230, vx: 0, vy: 0 },
      { id: this.nextId++, kind: 'cactus', x: w * 0.76, y: -230, vx: 0, vy: 0 },
      { id: this.nextId++, kind: 'trex', x: w * 0.58, y: -215, vx: -66, vy: 0, dir: -1, phase: 0.5 },
      { id: this.nextId++, kind: 'babyDino', x: w * 0.36, y: -215, vx: 74, vy: 0, dir: 1, phase: 1.3 },
      { id: this.nextId++, kind: 'giantBird', x: w * 0.84, y: 50, vx: -98, vy: 0, dir: -1, phase: 0.4 },
      {
        id: this.nextId++,
        kind: 'safe',
        x: w * 0.4,
        y: -230,
        vx: 0,
        vy: 0,
        active: false,
        color: '#FACC15',
        safeRobotName: 'Robô Sol',
        safeRobotColor: '#FACC15',
        puzzleSeq: seq,
      },
      { id: this.nextId++, kind: 'brokenStar', x: w * 0.5, y: -60, vx: 0, vy: 0, phase: 0.6 },
      { id: this.nextId++, kind: 'map', x: w * 0.72, y: -40, vx: 0, vy: 0, phase: 1.4 },
      { id: this.nextId++, kind: 'portal', x: w * 0.92, y: -180, vx: 0, vy: 0 },
    ];
    gameAudio.setMood('desert');
    this.showAchievement('Deserto Gigante!', 'Alcance o portal oásis para voltar à Ilha dos Dinossauros!', 4.2);
    this.emitHud();
  }

  private startCloudAscent(): void {
    this.bonusPhase = 'cloudAscent';
    this.bonusTimer = 0;
    this.advScrollY = 0;
    this.advProgress = 0;
    this.advGoal = 1400;
    this.advStageLabel = 'Nuvens até o Espaço';
    this.advIsHiding = false;
    this.advOnVine = false;
    this.bird.x = this.laneWidth * 0.5;
    this.bird.y = -80;
    this.bird.vx = 0;
    this.bird.vy = 720;

    const w = this.laneWidth;
    this.advEntities = [];
    for (let i = 0; i < 6; i += 1) {
      this.advEntities.push({
        id: this.nextId++,
        kind: 'cloudStep',
        x: w * (0.22 + (i % 3) * 0.28),
        y: -150 + i * 74,
        w: 98,
        vx: 0,
        vy: 0,
        phase: i * 0.5,
      });
    }
    this.advEntities.push(
      { id: this.nextId++, kind: 'brokenStar', x: w * 0.3, y: 20, vx: 0, vy: 0, phase: 0.5 },
      { id: this.nextId++, kind: 'map', x: w * 0.7, y: 110, vx: 0, vy: 0, phase: 1.4 }
    );

    gameAudio.setMood('sunny');
    this.showAchievement('Subindo nas Nuvens!', 'Rumo ao espaço sideral!', 3.2);
    this.emitHud();
  }

  private loseAdventureLife(knockX: number): void {
    if (this.bird.hitFlash > 0 || this.advIsHiding) return;
    this.bird.hitFlash = 1.2;
    this.advLives = Math.max(0, this.advLives - 1);
    this.bird.vx = knockX;
    this.bird.vy = 420;
    this.shakeMag = Math.max(this.shakeMag, 9);
    gameAudio.lifeLost();
    this.spawnSparkles(this.bird.x, this.bird.y, '#FB7185', 10);

    if (this.advLives <= 0) {
      // Friendly respawn at checkpoint with fresh lives so kids keep having fun!
      this.advLives = MAX_BONUS_LIVES;
      this.bird.x = this.laneWidth * 0.22;
      this.bird.y = this.advRespawnY;
      gameAudio.checkpoint();
      this.showAchievement('Renasceu no Checkpoint!', 'Vidas recarregadas: 10/10!', 3.0);
    }
  }

  private updateAdventureStage(dt: number): void {
    if (this.advPuzzle?.active || this.celsiusChat?.active) {
      // Pause enemies politely while solving the Robot Safe puzzle or chatting with Celsius!
      return;
    }
    if (this.advPuzzleCooldown > 0) this.advPuzzleCooldown = Math.max(0, this.advPuzzleCooldown - dt);
    if (this.advBeamTimer > 0) this.advBeamTimer = Math.max(0, this.advBeamTimer - dt);
    if (this.advVineTimer > 0) {
      this.advVineTimer = Math.max(0, this.advVineTimer - dt);
      if (this.advVineTimer <= 0) this.advOnVine = false;
    }

    // Player 1 controls (Arrows / touch / pointer / TV gamepad)
    let mx = 0;
    if (this.keys.left) mx -= 1;
    if (this.keys.right) mx += 1;
    if (mx === 0) mx = this.touchMove;
    const isIsland =
      this.bonusPhase === 'dinoIsland' ||
      this.bonusPhase === 'snakeIsland' ||
      this.bonusPhase === 'celsiusCavern' ||
      this.bonusPhase === 'alaskaStage' ||
      this.bonusPhase === 'witchSwamp' ||
      this.bonusPhase === 'desertStage';
    const isVertical = this.bonusPhase === 'starfishEscape' || this.bonusPhase === 'cloudAscent';

    const targetVx = mx !== 0
      ? mx * 320
      : this.pointerActive && this.pointerTargetLaneX !== null
        ? Math.max(-320, Math.min(320, (this.pointerTargetLaneX - this.bird.x) * 6.5))
        : 0;
    this.bird.vx += (targetVx - this.bird.vx) * Math.min(1, dt * 11);
    if (Math.abs(this.bird.vx) > 15) this.bird.facing = this.bird.vx >= 0 ? 1 : -1;
    if (this.keys.up && this.bird.vy < 180) this.bird.vy = 520;

    this.bird.vy += (isVertical ? -940 : -920) * dt;
    this.bird.x = Math.max(28, Math.min(this.laneWidth - 28, this.bird.x + this.bird.vx * dt));
    this.bird.y += this.bird.vy * dt;

    // Optional Player 2 co-op bird follows gracefully!
    if (this.twoPlayerCoop && this.p2Bird) {
      this.p2Bird.x += (this.bird.x - 42 * this.bird.facing - this.p2Bird.x) * Math.min(1, dt * 4.5);
      this.p2Bird.y += (this.bird.y + 18 - this.p2Bird.y) * Math.min(1, dt * 4.5);
      this.p2Bird.wingPhase += dt * 16;
      this.p2Bird.facing = this.bird.facing;
    }

    if (isIsland) {
      const floorY = -205;
      if (this.bird.y < floorY) {
        this.bird.y = floorY;
        this.bird.vy = this.keys.up || this.touchMoveY > 0.2 ? 560 : 0;
      }
      // Tall free-roam canopy ceiling so players can climb high above the trees & cipós!
      if (this.bird.y > 280) {
        this.bird.y = 280;
        this.bird.vy = Math.min(0, this.bird.vy);
      }
      // Smooth free-roam climbing on cipós (hold ↑ or tap Voar to climb straight up!)
      if (this.advOnVine) {
        if (this.keys.up || this.touchMoveY > 0.15) {
          this.bird.vy = 290;
        } else if (this.touchMoveY < -0.15) {
          this.bird.vy = -220;
        } else {
          this.bird.vy = Math.max(-80, this.bird.vy * 0.4);
        }
      }
      this.advProgress = Math.min(this.advGoal, this.bonusTimer);
    } else if (isVertical) {
      if (this.bird.y < -200) {
        this.bird.y = -180;
        this.bird.vy = 690;
        gameAudio.starfishBounce();
      }
      if (this.bird.y > 70) {
        const shift = this.bird.y - 70;
        this.bird.y = 70;
        this.advScrollY += shift;
        this.advProgress = Math.min(this.advGoal, this.advScrollY);
        for (const e of this.advEntities) {
          if (e.kind !== 'squidTentacle') {
            e.y -= shift;
            if (e.y < -260) {
              if (e.kind === 'starfish' || e.kind === 'cloudStep') {
                e.y = 220 + Math.random() * 45;
                e.x = this.laneWidth * (0.18 + Math.random() * 0.64);
              } else if (e.kind === 'brokenStar' || e.kind === 'map') {
                e.y = 240 + Math.random() * 90;
                e.x = this.laneWidth * (0.18 + Math.random() * 0.64);
                e.defeated = false;
              } else if (e.kind === 'giantSquid' || e.kind === 'babySquid' || e.kind === 'miniMonster') {
                e.y = 180;
              }
            }
          }
        }
      }
    }

    // Update entities & collisions
    this.advIsHiding = false;
    for (const e of this.advEntities) {
      if (e.defeated) continue;

      if (e.kind === 'starfish' || e.kind === 'cloudStep') {
        if (this.bird.vy < 0 && Math.abs(this.bird.x - e.x) < 54 && Math.abs(this.bird.y - (e.y + 18)) < 32) {
          this.bird.vy = e.kind === 'starfish' ? 760 : 730;
          this.bird.squashX = 1.28;
          this.bird.squashY = 0.74;
          gameAudio.starfishBounce();
          this.spawnSparkles(e.x, e.y + 16, e.kind === 'starfish' ? '#FDE047' : '#FFFFFF', 7);
        }
      } else if (e.kind === 'brokenStar' || e.kind === 'map') {
        if (Math.hypot(this.bird.x - e.x, this.bird.y - e.y) < 42) {
          e.defeated = true;
          if (e.kind === 'brokenStar') {
            this.advBrokenStars += 1;
            this.score += 80;
          } else {
            this.advMaps += 1;
            this.score += 120;
          }
          gameAudio.star(this.advBrokenStars + this.advMaps);
          this.spawnSparkles(e.x, e.y, '#FDE047', 10);
        }
      } else if (e.kind === 'iceCube') {
        if (Math.hypot(this.bird.x - e.x, this.bird.y - e.y) < 46) {
          e.defeated = true;
          this.advIceCubes += 1;
          this.score += 90;
          gameAudio.star(this.advIceCubes + 1);
          this.spawnSparkles(e.x, e.y, '#7DD3FC', 10);
          if (this.advIceCubes >= this.ICE_CUBES_GOAL && !this.advSnowmanBuilt) {
            this.advSnowmanBuilt = true;
            this.advEntities.push({
              id: this.nextId++,
              kind: 'snowman',
              x: this.laneWidth * 0.56,
              y: -215,
              vx: 54,
              vy: 0,
              dir: 1,
              phase: 0,
            });
            gameAudio.snowmanReady();
            this.showAchievement('Boneco de Neve Vivo!', 'Ele vai distrair o homem das cavernas e enfrentar os ursos!', 4.2);
          }
        }
      } else if (e.kind === 'snowman') {
        e.x += e.vx * dt;
        if (e.x < 50 || e.x > this.laneWidth - 50) e.vx = -e.vx;
        for (const other of this.advEntities) {
          if (!other.defeated && (other.kind === 'polarBear' || other.kind === 'frozenCaveman')) {
            if (Math.hypot(e.x - other.x, e.y - other.y) < 72) {
              other.vx = other.x < e.x ? -95 : 95;
              this.spawnSparkles(other.x, other.y + 20, '#BAE6FD', 6);
            }
          }
        }
      } else if (e.kind === 'celsius') {
        if (!this.celsiusJoined && Math.hypot(this.bird.x - e.x, this.bird.y - e.y) < 58) {
          this.celsiusJoined = true;
          this.celsiusChat = {
            active: true,
            messages: [
              { from: 'celsius', text: 'Oi! Sou o Celsius, a raposa de fogo! Minhas 2 caudas giram para voar!' },
            ],
            quickReplies: [
              'Oi Celsius! Vamos ser amigos!',
              'Use seu poder de fogo nos gansos!',
              'Adorei suas duas caudas!',
            ],
          };
          gameAudio.star(5);
          this.emitHud();
          return;
        }
        if (this.celsiusJoined) {
          e.x += (this.bird.x - this.bird.facing * 52 - e.x) * Math.min(1, dt * 5);
          e.y += (this.bird.y + 42 - e.y) * Math.min(1, dt * 5);
          e.dir = this.bird.facing;
        }
      } else if (e.kind === 'witchRemote') {
        if (Math.hypot(this.bird.x - e.x, this.bird.y - e.y) < 48) {
          e.defeated = true;
          this.advHasWitchRemote = true;
          this.score += 200;
          gameAudio.safeUnlock();
          this.spawnRainbowBurst(e.x, e.y);
          this.showAchievement('Controle Encontrado!', 'Procure o portão escondido à direita para ir ao Deserto!', 4.0);
        }
      } else if (e.kind === 'hiddenGate') {
        if (!e.revealed && Math.abs(this.bird.x - e.x) < 120) {
          e.revealed = true;
          this.advGateFound = true;
          this.showAchievement('Portão Escondido Encontrado!', this.advHasWitchRemote ? 'Abrindo com o controle!' : 'Pegue o controle na casa da bruxa!', 3.2);
        }
        if (e.revealed && this.advHasWitchRemote && !e.active) {
          e.active = true;
          this.advGateOpened = true;
          gameAudio.gateOpen();
          this.spawnRainbowBurst(e.x, e.y + 20);
        }
        if (e.active && Math.hypot(this.bird.x - e.x, this.bird.y - (e.y + 25)) < 58) {
          gameAudio.victory();
          this.startDesertStage();
          return;
        }
      } else if (e.kind === 'cluePaper') {
        if (Math.hypot(this.bird.x - e.x, this.bird.y - e.y) < 46) {
          e.defeated = true;
          const idx = e.clueIndex ?? 0;
          if (!this.advFoundMask[idx]) {
            this.advFoundMask[idx] = true;
            this.advCluePapersFound += 1;
          }
          this.score += 150;
          gameAudio.star(this.advCluePapersFound + 2);
          this.spawnSparkles(e.x, e.y, '#FDE047', 12);
          this.showAchievement(
            `Papel #${idx + 1} Achado!`,
            `Número do cofre: ${e.clueDigit ?? '?'} (${this.advCluePapersFound}/${this.advCluePapersGoal})`,
            3.4
          );
        }
      } else if (e.kind === 'tree') {
        if (Math.abs(this.bird.x - e.x) < 48 && this.bird.y < e.y + 150) {
          this.advIsHiding = true;
        }
        // Walkable giant 3D tree canopy top so players can jump/climb right onto every tree!
        const canopyTopY = e.y + 195;
        if (this.bird.vy <= 0 && Math.abs(this.bird.x - e.x) < 58 && this.bird.y >= canopyTopY - 22 && this.bird.y <= canopyTopY + 26) {
          this.bird.y = canopyTopY;
          this.bird.vy = this.keys.up || this.touchMoveY > 0.2 ? 560 : 0;
        }
      } else if (e.kind === 'vine') {
        // Grab & climb straight UP any cipó hanging above or beside the trees!
        if (Math.abs(this.bird.x - e.x) < 38 && this.bird.y >= e.y - 210 && this.bird.y <= e.y + 20) {
          this.advOnVine = true;
          this.advVineTimer = 0.28;
          if (this.bird.vy < 140 && (this.keys.up || this.touchMoveY > 0.15)) {
            this.bird.vy = 320;
            gameAudio.vineSwing();
            this.spawnSparkles(this.bird.x, this.bird.y, '#86EFAC', 4);
          }
        }
      } else if (e.kind === 'safe' && !e.active && this.advPuzzleCooldown <= 0) {
        if (Math.hypot(this.bird.x - e.x, this.bird.y - (e.y + 24)) < 56) {
          const seq = e.puzzleSeq ?? [3, 1, 4, 2];
          this.advPuzzle = {
            active: true,
            safeId: e.id,
            robotName: e.safeRobotName ?? 'Robô Turbo',
            robotColor: e.safeRobotColor ?? '#38BDF8',
            sequence: seq,
            entered: [],
            solved: false,
            revealedMask: this.advFoundMask.slice(0, seq.length),
            papersFound: this.advCluePapersFound,
            papersTotal: seq.length,
          };
          this.emitHud();
          return;
        }
      } else if (e.kind === 'portal') {
        if (Math.hypot(this.bird.x - e.x, this.bird.y - (e.y + 25)) < 56) {
          gameAudio.victory();
          this.spawnConfetti(e.x, e.y + 30, 30);
          if (this.bonusPhase === 'dinoIsland') {
            this.startSnakeIsland();
            return;
          }
          if (this.bonusPhase === 'snakeIsland') {
            this.startCelsiusCavern();
            return;
          }
          if (this.bonusPhase === 'celsiusCavern') {
            this.startAlaskaStage();
            return;
          }
          if (this.bonusPhase === 'alaskaStage') {
            this.startWitchSwamp();
            return;
          }
          if (this.bonusPhase === 'desertStage') {
            this.startDinoIsland();
            return;
          }
        }
      } else if (
        e.kind === 'giantSquid' ||
        e.kind === 'babySquid' ||
        e.kind === 'miniMonster' ||
        e.kind === 'babyDino' ||
        e.kind === 'trex' ||
        e.kind === 'giantBird' ||
        e.kind === 'giantSnake' ||
        e.kind === 'boitata' ||
        e.kind === 'hunterKid' ||
        e.kind === 'giantGoose' ||
        e.kind === 'polarBear' ||
        e.kind === 'frozenCaveman' ||
        e.kind === 'alligator' ||
        e.kind === 'kidWitch'
      ) {
        e.x += e.vx * dt;
        if (!this.celsiusScareTriggered || (e.kind !== 'hunterKid' && e.kind !== 'giantGoose')) {
          if (e.x < 38) {
            e.x = 38;
            e.vx = Math.abs(e.vx);
            e.dir = 1;
          } else if (e.x > this.laneWidth - 38) {
            e.x = this.laneWidth - 38;
            e.vx = -Math.abs(e.vx);
            e.dir = -1;
          }
        } else if (e.x < -80 || e.x > this.laneWidth + 80) {
          e.defeated = true;
        }
        if (e.kind === 'miniMonster') {
          e.x += Math.sign(this.bird.x - e.x) * 28 * dt;
          e.y += Math.sign(this.bird.y - e.y) * 20 * dt;
        } else if (e.kind === 'giantSquid' || e.kind === 'babySquid') {
          e.y += Math.sign(this.bird.y - e.y) * (e.kind === 'babySquid' ? 28 : 16) * dt;
        }
        const hitDist = e.kind === 'boitata' || e.kind === 'giantSquid' || e.kind === 'trex' ? 48 : 34;
        if (Math.hypot(this.bird.x - e.x, this.bird.y - e.y) < hitDist) {
          this.loseAdventureLife(this.bird.x < e.x ? -220 : 220);
        }
      } else if (e.kind === 'squidTentacle') {
        if (Math.abs(this.bird.x - e.x) < 34 && Math.abs(this.bird.y - (e.y + 65)) < 48) {
          this.loseAdventureLife(this.bird.x < e.x ? -180 : 180);
        }
      }
    }

    // Friendly classic toy hero robots follow player & zap enemies!
    for (const rb of this.advRobots) {
      const tx = this.bird.x - this.bird.facing * 48;
      const ty = this.bird.y + 42;
      rb.x += (tx - rb.x) * Math.min(1, dt * 6.5);
      rb.y += (ty - rb.y) * Math.min(1, dt * 6.5);
      rb.zapCooldown -= dt;
      if (rb.zapCooldown <= 0) {
        const target = this.advEntities.find(
          (e) =>
            !e.defeated &&
            (e.kind === 'babyDino' ||
              e.kind === 'trex' ||
              e.kind === 'giantBird' ||
              e.kind === 'giantSnake' ||
              e.kind === 'boitata') &&
            Math.hypot(e.x - rb.x, e.y - rb.y) < 250
        );
        if (target) {
          rb.zapCooldown = 1.65;
          target.defeated = true;
          this.advBeamTarget = { fromX: rb.x, fromY: rb.y, x: target.x, y: target.y };
          this.advBeamTimer = 0.28;
          this.score += 180;
          gameAudio.robotZap();
          this.spawnRainbowBurst(target.x, target.y);
        }
      }
    }

    // Stage transitions for vertical climbs
    if (this.bonusPhase === 'starfishEscape' && this.advProgress >= this.advGoal) {
      gameAudio.victory();
      this.startDinoIsland();
    } else if (this.bonusPhase === 'cloudAscent' && this.advProgress >= this.advGoal) {
      this.advEntities = [];
      this.advRobots = [];
      const restore = this.savedSkyState;
      this.bonusPhase = 'ascending';
      this.bonusTimer = 0;
      this.bonusDuration = ASCEND_DURATION;
      this.exitSplashPlayed = false;
      if (restore) {
        this.oceanY = restore.oceanY;
        this.diveTargetOceanY = restore.oceanY;
        this.diveStartY = restore.birdY + 110;
        this.bird.x = this.laneWidth * 0.5;
        this.bird.y = restore.oceanY - 70;
        this.cameraY = restore.oceanY - 30;
      }
      this.bird.vx = 0;
      this.bird.vy = 920;
      gameAudio.setMood(this.getLevelConfig(this.level).musicMood);
      this.showAchievement('Explorador Lendário!', 'Aventura completa: Ilhas, Celsius, Alasca, Bruxa, Deserto e Espaço!', 4.8);
      this.emitHud();
    }
  }

  private emitHud(): void {
    const cfg = this.getLevelConfig(this.level);
    const levelProgress = Math.max(
      0,
      Math.min(1, (this.maxAltitude - this.levelStartAltitude) / cfg.altitudeGoal)
    );
    const monstersLeft = Math.max(0, this.monstersTotal - this.monstersDefeated);
    const stageProgress = Math.max(0, Math.min(1, this.advProgress / Math.max(1, this.advGoal)));

    this.onHud({
      mode: this.mode,
      previousModeBeforeOverlay: this.previousModeBeforeOverlay,
      score: Math.floor(this.score),
      runCoins: this.runCoins,
      totalCoins: this.save.coins,
      energy: Math.round(this.bird.energy),
      level: this.level,
      levelName: cfg.name,
      levelZone: cfg.zoneLabel,
      levelProgress,
      altitude: Math.floor(this.maxAltitude),
      highScore: Math.max(this.save.highScore, Math.floor(this.score)),
      highestLevel: Math.max(this.save.highestLevel, this.level),
      powerUps: {
        shield: this.bird.shield,
        superJump: this.bird.superJump,
        superSpeed: this.bird.superSpeed,
      },
      fps: this.currentFps,
      endless: this.endless,
      newRecord: this.newRecord,
      defeatReason: this.defeatReason,
      levelUpBanner: this.levelUpBanner,
      powerUpBanner: this.powerUpBanner,
      starsCollected: this.starsCollected,
      starsGoal: STARS_GOAL,
      bonusUsed: this.bonusUsedThisRun,
      bonusStage: {
        active: this.bonusPhase !== 'none',
        phase: this.bonusPhase,
        monstersLeft,
        monstersTotal: this.monstersTotal,
        timer: this.bonusTimer,
        lives: this.advLives,
        maxLives: MAX_BONUS_LIVES,
        brokenStars: this.advBrokenStars,
        mapsCollected: this.advMaps,
        robotsUnlocked: this.advRobotsUnlocked,
        isHiding: this.advIsHiding,
        onVine: this.advOnVine,
        checkpointReached: this.advCheckpoint,
        stageProgress,
        stageLabel: this.advStageLabel,
        puzzle: this.advPuzzle,
        twoPlayerCoop: this.twoPlayerCoop,
        celsiusJoined: this.celsiusJoined,
        celsiusChat: this.celsiusChat,
        iceCubes: this.advIceCubes,
        iceCubesGoal: this.ICE_CUBES_GOAL,
        snowmanBuilt: this.advSnowmanBuilt,
        hasWitchRemote: this.advHasWitchRemote,
        gateFound: this.advGateFound,
        gateOpened: this.advGateOpened,
        cluePapers: this.advCluePapersFound,
        cluePapersGoal: this.advCluePapersGoal,
      },
      achievementToast: this.achievementToast,
    });
  }
}
