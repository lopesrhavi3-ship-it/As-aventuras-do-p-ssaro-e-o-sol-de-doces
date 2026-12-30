import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildCandy3D,
  buildCoin3D,
  buildHazard3D,
  buildPlatform3D,
  buildSeaMonster3D,
  buildSolarBody3D,
  buildStar3D,
  SeaMonsterRig3D,
} from './models3d';
import { drawBirdSprite } from './renderer';
import {
  buildAlligator3D,
  buildCaveArch3D,
  buildCelsiusFox3D,
  buildCheckpointFlag3D,
  buildCluePaper3D,
  buildDesertCactus3D,
  buildDino3D,
  buildFrozenCaveman3D,
  buildGiantBird3D,
  buildGiantGoose3D,
  buildHeroRobot3D,
  buildHiddenGate3D,
  buildHunterKid3D,
  buildIceCube3D,
  buildIslandPortal3D,
  buildJungleTree3D,
  buildKidWitch3D,
  buildLivingSnowman3D,
  buildMapScroll3D,
  buildMiniChaser3D,
  buildPolarBear3D,
  buildRobotSafe3D,
  buildSnake3D,
  buildSquid3D,
  buildSquidTentacleHand3D,
  buildStarfishPad3D,
  buildVine3D,
  buildWitchHouse3D,
  buildWitchRemote3D,
  SquidRig3D,
} from './adventureModels3d';
import {
  createCausticsTexture,
  createCloudPuffTexture,
  createEarthSoilTexture,
  createGrassTexture,
  createOceanWaterTexture,
  createRealisticSunTexture,
  createRockTextures,
  createSandTexture,
  createSnowTexture,
  createSwampMudTexture,
  createWaterBumpTexture,
} from './realTextures';
import {
  BonusStagePhase,
  CandyKind,
  FeaturedSolarBody,
  getLevelConfig,
  GraphicsQuality,
  PlanetVariant,
  PlatformKind,
  SeaMonsterKind,
} from './types';

export interface SceneBirdState {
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

export interface ScenePlatformState {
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

export interface SceneCandyState {
  id: number;
  x: number;
  y: number;
  kind: CandyKind;
  rainbow: boolean;
  phase: number;
  collected: boolean;
}

export interface SceneCoinState {
  id: number;
  x: number;
  y: number;
  phase: number;
  collected: boolean;
}

export interface SceneStarState {
  id: number;
  x: number;
  y: number;
  phase: number;
  collected: boolean;
}

export interface SceneHazardState {
  id: number;
  x: number;
  y: number;
  r: number;
  kind: 'stormCloud' | 'grumpyBird' | 'meteor';
  dir: number;
  phase: number;
  defeated: boolean;
}

export interface SceneSeaMonsterState {
  id: number;
  x: number;
  y: number;
  vx: number;
  vy: number;
  hp: number;
  maxHp: number;
  kind: SeaMonsterKind;
  phase: number;
  hitFlash: number;
  defeated: boolean;
}

export interface SceneBubbleShotState {
  id: number;
  x: number;
  y: number;
  r: number;
}

export interface SceneParticleState {
  x: number;
  y: number;
  z?: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'star' | 'drop' | 'confetti' | 'ring';
}

export type AdventureItemKind =
  | 'starfish'
  | 'brokenStar'
  | 'map'
  | 'miniMonster'
  | 'giantSquid'
  | 'babySquid'
  | 'squidTentacle'
  | 'babyDino'
  | 'trex'
  | 'giantBird'
  | 'giantSnake'
  | 'boitata'
  | 'tree'
  | 'vine'
  | 'safe'
  | 'checkpoint'
  | 'portal'
  | 'cloudStep'
  | 'hunterKid'
  | 'giantGoose'
  | 'caveArch'
  | 'celsius'
  | 'iceCube'
  | 'snowman'
  | 'polarBear'
  | 'frozenCaveman'
  | 'alligator'
  | 'kidWitch'
  | 'witchHouse'
  | 'witchRemote'
  | 'hiddenGate'
  | 'cactus'
  | 'cluePaper';

export interface AdventureEntityState {
  id: number;
  kind: AdventureItemKind;
  x: number;
  y: number;
  w?: number;
  dir?: number;
  phase?: number;
  clueDigit?: number;
  clueIndex?: number;
  active?: boolean;
  revealed?: boolean;
  color?: string;
}

export interface AdventureRobotState {
  id: number;
  x: number;
  y: number;
  color: string;
  zapping?: boolean;
}

export interface AdventureSceneData {
  scrollY: number;
  entities: AdventureEntityState[];
  robots: AdventureRobotState[];
  isHiding: boolean;
  beamTarget?: { x: number; y: number; fromX: number; fromY: number } | null;
}

export interface Scene3DFrame {
  width: number;
  height: number;
  laneWidth: number;
  cameraY: number;
  oceanY: number;
  time: number;
  levelBlend: number;
  graphics: GraphicsQuality;
  brightness: number;
  shakeX: number;
  shakeY: number;
  bird: SceneBirdState;
  partnerBird?: SceneBirdState | null;
  ropeTension?: number;
  platforms: ScenePlatformState[];
  candies: SceneCandyState[];
  coins: SceneCoinState[];
  stars: SceneStarState[];
  hazards: SceneHazardState[];
  particles: SceneParticleState[];
  bonusPhase: BonusStagePhase;
  bonusProgress: number; // 0..1 within current phase
  monsters: SceneSeaMonsterState[];
  shots: SceneBubbleShotState[];
  adventure?: AdventureSceneData | null;
  isTitleDemo: boolean;
}

// Pixel-to-Three.js unit conversion
const S = 1 / 28;
const _tmpVec = new THREE.Vector3();
const _tmpVec2 = new THREE.Vector3();
const _tmpColor = new THREE.Color();
const _tmpColor2 = new THREE.Color();
const _tmpMatrix = new THREE.Matrix4();
const _tmpQuat = new THREE.Quaternion();
const _tmpScale = new THREE.Vector3();
const _tmpEuler = new THREE.Euler();

function detectSoftwareGl(): boolean {
  try {
    const c = document.createElement('canvas');
    const gl = c.getContext('webgl2') || c.getContext('webgl');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

interface BirdSprite2D {
  root: THREE.Group;
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
  texture: THREE.CanvasTexture;
  mat: THREE.SpriteMaterial;
  sprite: THREE.Sprite;
  shieldMesh: THREE.Mesh;
  speedRing: THREE.Mesh;
}

export class Scene3DRenderer {
  public readonly isSoftwareGl: boolean;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private container: HTMLElement;

  // Lights
  private hemiLight: THREE.HemisphereLight;
  private keyLight: THREE.DirectionalLight;
  private rimLight: THREE.DirectionalLight;

  // Sky / backdrop
  private skyCanvas: HTMLCanvasElement;
  private skyCtx: CanvasRenderingContext2D;
  private skyTex: THREE.CanvasTexture;
  private sunMesh: THREE.Sprite;
  private starField: THREE.InstancedMesh;
  private skyCloudsGroup: THREE.Group;
  private skyCloudSeeds: Array<{ sprite: THREE.Sprite; baseX: number; relY: number; z: number; spd: number; scale: number }> = [];
  private lastSkyKey = '';

  // Solar System hero backdrop
  private solarBodyGroup: THREE.Group;
  private activeSolarBody: FeaturedSolarBody = 'none';

  // Ocean Surface
  private oceanMesh: THREE.Mesh;
  private oceanBasePos: Float32Array;
  private oceanMap: THREE.CanvasTexture;
  private oceanBump: THREE.CanvasTexture;
  private splashCrown: THREE.Mesh;
  private splashRing: THREE.Mesh;

  // Underwater Bonus Stage Decor
  private underwaterGroup: THREE.Group;
  private seaweeds: THREE.Object3D[] = [];
  private underwaterBubbles: THREE.InstancedMesh;
  private causticsTex: THREE.CanvasTexture;
  private bubbleSeeds: Array<{ x: number; y: number; z: number; spd: number; r: number }> = [];

  // Hero & partner crisp 2D illustrated birds inside the realistic full-3D world!
  private birdRig: BirdSprite2D;
  private partnerRig: BirdSprite2D | null = null;
  private ropeMesh: THREE.Mesh | null = null;
  private ropeMat: THREE.MeshStandardMaterial | null = null;

  // Dynamic entity maps
  private platformMeshes = new Map<number, THREE.Group>();
  private candyMeshes = new Map<number, THREE.Group>();
  private coinMeshes = new Map<number, THREE.Group>();
  private starMeshes = new Map<number, THREE.Group>();
  private hazardMeshes = new Map<number, THREE.Group>();
  private monsterRigs = new Map<number, SeaMonsterRig3D>();
  private shotMeshes = new Map<number, THREE.Mesh>();

  // Adventure 3D world pools (Starfish escape, Dino Island, Snake Island, Cloud Ascent)
  private adventureMeshes = new Map<number, { mesh: THREE.Group; kind: AdventureItemKind; active?: boolean; revealed?: boolean; squid?: SquidRig3D }>();
  private robotMeshes = new Map<number, THREE.Group>();
  private islandGroundGroup: THREE.Group;
  private islandGrassMat: THREE.MeshStandardMaterial;
  private mountainMat: THREE.MeshStandardMaterial;
  private biomeGroundMaps: {
    grass: THREE.CanvasTexture;
    soil: THREE.CanvasTexture;
    snow: THREE.CanvasTexture;
    mud: THREE.CanvasTexture;
    sand: THREE.CanvasTexture;
  };
  private beamLine: THREE.Line;

  // Pooled 3D particle instanced mesh
  private particleMesh: THREE.InstancedMesh;
  private readonly MAX_PARTICLES = 180;

  // Shared geometries/materials
  private shotGeo = new THREE.SphereGeometry(0.42, 12, 10);
  private shotMat = new THREE.MeshPhysicalMaterial({
    color: '#A5F3FC',
    emissive: '#06B6D4',
    emissiveIntensity: 0.65,
    transparent: true,
    opacity: 0.85,
    roughness: 0.08,
    clearcoat: 1,
  });

  // Smoothed camera state
  private camPos = new THREE.Vector3(0, 8, 28);
  private camLook = new THREE.Vector3(0, 8, 0);

  constructor(container: HTMLElement) {
    this.container = container;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.renderer.domElement.style.touchAction = 'none';

    container.innerHTML = '';
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2('#45AEF7', 0.0085);

    // Zero-dependency procedural studio environment map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.camera = new THREE.PerspectiveCamera(46, 1, 0.5, 280);
    this.camera.position.copy(this.camPos);

    // Natural 3-point real-life sunlight lighting
    this.hemiLight = new THREE.HemisphereLight('#DCEEFF', '#3B6E8C', 1.05);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight('#FFF3DC', 2.05);
    this.keyLight.position.set(16, 28, 22);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(2048, 2048);
      this.keyLight.shadow.camera.near = 2;
      this.keyLight.shadow.camera.far = 80;
      const d = 24;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0004;
      this.keyLight.shadow.normalBias = 0.025;
    }
    this.scene.add(this.keyLight);

    this.rimLight = new THREE.DirectionalLight('#BAE6FD', 0.62);
    this.rimLight.position.set(-18, 12, -16);
    this.scene.add(this.rimLight);

    // Sky vertical gradient texture
    this.skyCanvas = document.createElement('canvas');
    this.skyCanvas.width = 16;
    this.skyCanvas.height = 256;
    const sc = this.skyCanvas.getContext('2d');
    if (!sc) throw new Error('Canvas 2D indisponível.');
    this.skyCtx = sc;
    this.skyTex = new THREE.CanvasTexture(this.skyCanvas);
    this.skyTex.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = this.skyTex;

    const maxAniso = this.renderer.capabilities.getMaxAnisotropy();

    // Realistic optical solar corona disc
    const sunMat = new THREE.SpriteMaterial({
      map: createRealisticSunTexture(),
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.sunMesh = new THREE.Sprite(sunMat);
    this.sunMesh.scale.set(16, 16, 1);
    this.scene.add(this.sunMesh);

    // Drifting atmospheric cumulus cloud layer in the far sky
    this.skyCloudsGroup = new THREE.Group();
    const cloudTex = createCloudPuffTexture();
    for (let i = 0; i < 12; i += 1) {
      const mat = new THREE.SpriteMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.42 + (i % 3) * 0.14,
        depthWrite: false,
      });
      const sp = new THREE.Sprite(mat);
      const scale = 8 + (i % 4) * 3.5;
      const baseX = -22 + (i * 7.4) % 44;
      const relY = -8 + (i % 5) * 4.8;
      const z = -19 - (i % 4) * 3.2;
      sp.scale.set(scale * 1.9, scale * 0.92, 1);
      sp.position.set(baseX, relY, z);
      this.skyCloudsGroup.add(sp);
      this.skyCloudSeeds.push({
        sprite: sp,
        baseX,
        relY,
        z,
        spd: 0.35 + (i % 3) * 0.2,
        scale,
      });
    }
    this.scene.add(this.skyCloudsGroup);

    // 3D Starfield (InstancedMesh)
    const starGeo = new THREE.SphereGeometry(0.18, 6, 6);
    const starMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0 });
    this.starField = new THREE.InstancedMesh(starGeo, starMat, 120);
    this.starField.frustumCulled = false;
    for (let i = 0; i < 120; i += 1) {
      const s = (n: number) => Math.abs(Math.sin(n * 12.9898 + 78.233) * 43758.5453) % 1;
      _tmpVec.set((s(i * 3.1) - 0.5) * 62, (s(i * 7.3) - 0.5) * 52, -16 - s(i * 5.2) * 28);
      const r = 0.5 + s(i * 11.7) * 1.4;
      _tmpScale.setScalar(r);
      _tmpMatrix.compose(_tmpVec, _tmpQuat, _tmpScale);
      this.starField.setMatrixAt(i, _tmpMatrix);
    }
    this.starField.instanceMatrix.needsUpdate = true;
    this.scene.add(this.starField);

    // Solar system hero backdrop group
    this.solarBodyGroup = new THREE.Group();
    this.scene.add(this.solarBodyGroup);

    // Photorealistic animated 3D Ocean Surface with shimmering bump ripples & clearcoat
    const oceanGeo = new THREE.PlaneGeometry(92, 52, 36, 18);
    oceanGeo.rotateX(-Math.PI / 2);
    this.oceanBasePos = new Float32Array(oceanGeo.attributes.position.array);
    this.oceanMap = createOceanWaterTexture(maxAniso);
    this.oceanBump = createWaterBumpTexture(maxAniso);
    const oceanMat = new THREE.MeshPhysicalMaterial({
      map: this.oceanMap,
      bumpMap: this.oceanBump,
      bumpScale: 0.22,
      color: '#0E94B4',
      roughness: 0.14,
      metalness: 0.24,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      transparent: true,
      opacity: 0.92,
    });
    this.oceanMesh = new THREE.Mesh(oceanGeo, oceanMat);
    this.oceanMesh.receiveShadow = true;
    this.scene.add(this.oceanMesh);

    // Splash crown & ring for dramatic dive impact!
    this.splashCrown = new THREE.Mesh(
      new THREE.CylinderGeometry(3.4, 1.8, 3.8, 16, 1, true),
      new THREE.MeshBasicMaterial({ color: '#E0F2FE', transparent: true, opacity: 0, side: THREE.DoubleSide })
    );
    this.splashCrown.visible = false;
    this.scene.add(this.splashCrown);

    this.splashRing = new THREE.Mesh(
      new THREE.TorusGeometry(2.2, 0.26, 8, 28),
      new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0 })
    );
    this.splashRing.rotation.x = Math.PI / 2;
    this.splashRing.visible = false;
    this.scene.add(this.splashRing);

    // === Underwater 3D Bonus Stage Environment ===
    this.underwaterGroup = new THREE.Group();
    this.underwaterGroup.visible = false;
    this.scene.add(this.underwaterGroup);

    // Realistic sandy reef floor with sun-dappled caustics
    const sandTex = createSandTexture(maxAniso);
    this.causticsTex = createCausticsTexture(maxAniso);
    const sandGeo = new THREE.PlaneGeometry(76, 40, 24, 10);
    sandGeo.rotateX(-Math.PI / 2);
    const sandPos = sandGeo.attributes.position;
    for (let i = 0; i < sandPos.count; i += 1) {
      const x = sandPos.getX(i);
      const z = sandPos.getZ(i);
      sandPos.setY(i, Math.sin(x * 0.25) * 0.5 + Math.cos(z * 0.35) * 0.35);
    }
    sandGeo.computeVertexNormals();
    const sand = new THREE.Mesh(
      sandGeo,
      new THREE.MeshStandardMaterial({
        map: sandTex,
        emissiveMap: this.causticsTex,
        emissive: '#BAE6FD',
        emissiveIntensity: 0.45,
        roughness: 0.94,
        metalness: 0,
      })
    );
    sand.position.set(0, -10.5, -2);
    this.underwaterGroup.add(sand);

    // Sunlit tropical underwater god-rays
    const rayMat = new THREE.MeshBasicMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.14,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    for (let i = 0; i < 6; i += 1) {
      const ray = new THREE.Mesh(new THREE.ConeGeometry(3.8, 34, 6, 1, true), rayMat);
      ray.position.set(-14 + i * 5.6, 8, -8 - (i % 2) * 3);
      ray.rotation.z = 0.22;
      this.underwaterGroup.add(ray);
    }

    // Colorful swaying 3D corals & neon seaweed along the reef
    const coralColors = ['#FF4D6D', '#FB923C', '#C084FC', '#FACC15', '#34D399'];
    for (let i = 0; i < 16; i += 1) {
      const x = -20 + i * 2.7;
      const z = -6 - (i % 3) * 2.8;
      if (i % 2 === 0) {
        const stem = new THREE.Group();
        stem.position.set(x, -10.5, z);
        const h = 4 + (i % 4) * 1.4;
        const leaf = new THREE.Mesh(
          new THREE.BoxGeometry(0.45, h, 0.2),
          new THREE.MeshStandardMaterial({
            color: i % 4 === 0 ? '#10B981' : '#22D3EE',
            roughness: 0.55,
            emissive: '#059669',
            emissiveIntensity: 0.2,
          })
        );
        leaf.position.y = h * 0.5;
        stem.add(leaf);
        this.underwaterGroup.add(stem);
        this.seaweeds.push(stem);
      } else {
        const coral = new THREE.Group();
        coral.position.set(x, -10.2, z);
        const cMat = new THREE.MeshStandardMaterial({
          color: coralColors[i % coralColors.length],
          roughness: 0.45,
          emissive: coralColors[i % coralColors.length],
          emissiveIntensity: 0.16,
        });
        for (let b = 0; b < 3; b += 1) {
          const branch = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 1.8 + b * 0.5, 8), cMat);
          branch.position.set((b - 1) * 0.45, 0.8 + b * 0.15, 0);
          branch.rotation.z = (1 - b) * 0.35;
          coral.add(branch);
        }
        this.underwaterGroup.add(coral);
      }
    }

    // Sparkling underwater rising bubbles (InstancedMesh)
    const bubGeo = new THREE.SphereGeometry(0.26, 8, 8);
    const bubMat = new THREE.MeshBasicMaterial({ color: '#E0F2FE', transparent: true, opacity: 0.55 });
    this.underwaterBubbles = new THREE.InstancedMesh(bubGeo, bubMat, 55);
    this.underwaterBubbles.frustumCulled = false;
    for (let i = 0; i < 55; i += 1) {
      this.bubbleSeeds.push({
        x: (Math.random() - 0.5) * 32,
        y: (Math.random() - 0.5) * 24,
        z: -8 + Math.random() * 12,
        spd: 1.5 + Math.random() * 2.5,
        r: 0.4 + Math.random() * 1.1,
      });
    }
    this.underwaterGroup.add(this.underwaterBubbles);

    // Primary hero crisp 2D bird sprite inside the realistic full-3D world!
    this.birdRig = this.createBirdSprite2D();
    this.scene.add(this.birdRig.root);

    // === Realistic Earth Island Ground Group (biome-textured terrain, dune sand rim, craggy snow-capped 3D mountain range & reflective sea) ===
    const grassTex = createGrassTexture(maxAniso);
    const soilTex = createEarthSoilTexture(maxAniso);
    const snowTex = createSnowTexture(maxAniso);
    const mudTex = createSwampMudTexture(maxAniso);
    const rockTexPair = createRockTextures(maxAniso);
    this.biomeGroundMaps = {
      grass: grassTex,
      soil: soilTex,
      snow: snowTex,
      mud: mudTex,
      sand: sandTex,
    };
    this.islandGroundGroup = new THREE.Group();
    this.islandGroundGroup.visible = false;
    this.islandGrassMat = new THREE.MeshStandardMaterial({
      map: grassTex,
      color: '#FFFFFF',
      roughness: 0.92,
      metalness: 0,
    });
    const ground = new THREE.Mesh(new THREE.CylinderGeometry(38, 44, 5.2, 36), this.islandGrassMat);
    ground.position.set(0, -11.2, -1.5);
    ground.receiveShadow = true;
    const sandRim = new THREE.Mesh(
      new THREE.CylinderGeometry(45, 52, 2.6, 36),
      new THREE.MeshStandardMaterial({ map: sandTex, roughness: 0.95 })
    );
    sandRim.position.set(0, -13.1, -1.5);
    sandRim.receiveShadow = true;
    const seaUnder = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 140),
      new THREE.MeshPhysicalMaterial({
        map: this.oceanMap,
        bumpMap: this.oceanBump,
        bumpScale: 0.2,
        color: '#0D7F9C',
        roughness: 0.14,
        metalness: 0.24,
        clearcoat: 1.0,
        clearcoatRoughness: 0.08,
      })
    );
    seaUnder.rotation.x = -Math.PI / 2;
    seaUnder.position.set(0, -13.8, -2);
    // Panoramic distant 3D craggy granite mountain range with snow caps
    this.mountainMat = new THREE.MeshStandardMaterial({
      map: rockTexPair.map,
      bumpMap: rockTexPair.bumpMap,
      bumpScale: 0.35,
      color: '#5C6B73',
      roughness: 0.95,
      metalness: 0.02,
    });
    const snowCapMat = new THREE.MeshStandardMaterial({
      map: snowTex,
      color: '#F1F6FA',
      roughness: 0.88,
    });
    const peakConfigs = [
      [-48, -32, 16, 22],
      [-36, -38, 18, 28],
      [-24, -42, 16, 25],
      [-12, -46, 21, 34],
      [0, -48, 24, 38],
      [14, -45, 20, 31],
      [26, -40, 17, 26],
      [38, -35, 19, 29],
      [50, -30, 15, 21],
    ];
    for (const [mx, mz, mr, mh] of peakConfigs) {
      const peak = new THREE.Mesh(new THREE.ConeGeometry(mr, mh, 9), this.mountainMat);
      peak.position.set(mx, -13.8 + mh * 0.44, mz);
      peak.rotation.y = mx * 0.25;
      peak.receiveShadow = true;
      this.islandGroundGroup.add(peak);
      if (mh >= 28) {
        const capH = mh * 0.28;
        const cap = new THREE.Mesh(new THREE.ConeGeometry(mr * 0.29, capH, 9), snowCapMat);
        cap.position.set(mx, -13.8 + mh * 0.94 - capH * 0.5, mz);
        cap.rotation.y = mx * 0.25;
        this.islandGroundGroup.add(cap);
      }
    }
    this.islandGroundGroup.add(ground, sandRim, seaUnder);
    this.scene.add(this.islandGroundGroup);

    // Classic hero robot rainbow zap beam
    const beamGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(0, 0, 0),
      new THREE.Vector3(1, 0, 0),
    ]);
    this.beamLine = new THREE.Line(
      beamGeo,
      new THREE.LineBasicMaterial({ color: '#FDE047' })
    );
    this.beamLine.visible = false;
    this.scene.add(this.beamLine);

    // Pooled 3D particle burst mesh
    const pGeo = new THREE.SphereGeometry(0.28, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    this.particleMesh = new THREE.InstancedMesh(pGeo, pMat, this.MAX_PARTICLES);
    this.particleMesh.frustumCulled = false;
    this.particleMesh.count = 0;
    this.scene.add(this.particleMesh);
  }

  public getDomElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  public resize(width: number, height: number, graphics: GraphicsQuality): void {
    const safeW = Math.max(300, width);
    const safeH = Math.max(420, height);
    const dpr = this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, graphics === 'low' ? 1 : 2);
    this.renderer.setPixelRatio(dpr);
    this.renderer.setSize(safeW, safeH, false);
    this.camera.aspect = safeW / safeH;
    this.camera.updateProjectionMatrix();
  }

  private updateSkyGradient(top: string, mid: string, bottom: string, underwater: boolean): void {
    const key = underwater ? 'underwater' : `${top}|${mid}|${bottom}`;
    if (key === this.lastSkyKey) return;
    this.lastSkyKey = key;

    const grad = this.skyCtx.createLinearGradient(0, 0, 0, 256);
    if (underwater) {
      grad.addColorStop(0, '#00D2FF');
      grad.addColorStop(0.45, '#0284C7');
      grad.addColorStop(1, '#082F49');
    } else {
      grad.addColorStop(0, top);
      grad.addColorStop(0.55, mid);
      grad.addColorStop(1, bottom);
    }
    this.skyCtx.fillStyle = grad;
    this.skyCtx.fillRect(0, 0, 16, 256);
    this.skyTex.needsUpdate = true;

    if (this.scene.fog instanceof THREE.FogExp2) {
      this.scene.fog.color.set(underwater ? '#0284C7' : bottom);
      this.scene.fog.density = underwater ? 0.015 : 0.0068;
    }
  }

  private toWorldX(laneX: number, laneWidth: number): number {
    return (laneX - laneWidth * 0.5) * S;
  }

  private toWorldY(worldY: number): number {
    return worldY * S;
  }

  private createBirdSprite2D(): BirdSprite2D {
    const root = new THREE.Group();
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    const mat = new THREE.SpriteMaterial({
      map: texture,
      transparent: true,
      depthTest: true,
      depthWrite: false,
    });
    const sprite = new THREE.Sprite(mat);
    sprite.scale.set(4.1, 4.1, 1);
    root.add(sprite);

    const shieldMesh = new THREE.Mesh(
      new THREE.SphereGeometry(1.15, 20, 16),
      new THREE.MeshPhysicalMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.28,
        roughness: 0.1,
        metalness: 0.1,
        clearcoat: 1,
        depthWrite: false,
      })
    );
    shieldMesh.visible = false;
    root.add(shieldMesh);

    const speedRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.65, 0.1, 10, 28),
      new THREE.MeshBasicMaterial({
        color: '#FACC15',
        transparent: true,
        opacity: 0.85,
      })
    );
    speedRing.visible = false;
    root.add(speedRing);

    return { root, canvas, ctx, texture, mat, sprite, shieldMesh, speedRing };
  }

  private updateBirdRig(
    rig: BirdSprite2D,
    b: SceneBirdState,
    laneWidth: number,
    time: number,
    isBonusUnder: boolean,
    opts?: {
      divingGoggles?: boolean;
      gogglesOffset?: number;
      snorkelOffset?: number;
      diveTilt?: number;
    }
  ): void {
    const wx = this.toWorldX(b.x, laneWidth);
    const wy = this.toWorldY(b.y);
    rig.root.position.set(wx, wy, 0.72);

    // Draw crisp 2D illustrated bird every frame with full skin, outfit, flapping, blink & diving gear
    const { ctx, canvas } = rig;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.save();
    ctx.translate(canvas.width * 0.5, canvas.height * 0.52);

    const flipX = isBonusUnder ? 1 : b.facing >= 0 ? 1 : -1;
    let tilt = 0;
    if (opts?.diveTilt) {
      tilt = opts.diveTilt;
    } else if (isBonusUnder) {
      tilt = THREE.MathUtils.clamp(b.vy * 0.0009, -0.35, 0.35);
    } else {
      tilt = THREE.MathUtils.clamp(b.vx * 0.0009, -0.28, 0.28);
    }
    ctx.rotate(tilt);
    ctx.scale(flipX * b.squashX, b.squashY);

    drawBirdSprite(ctx, {
      skinId: b.skinId,
      outfitId: b.outfitId,
      time,
      wingAngle: Math.sin(b.wingPhase) * 0.72,
      tired: b.energy < 28,
      blink: Math.sin(time * 0.95) > 0.975,
      scale: 2.35,
      divingGoggles: opts?.divingGoggles,
      gogglesOffset: opts?.gogglesOffset,
      snorkelOffset: opts?.snorkelOffset,
      hitFlash: b.hitFlash,
    });
    ctx.restore();
    rig.texture.needsUpdate = true;

    // 3D Aura & turbo ring orbiting around the 2D bird
    rig.shieldMesh.visible = b.shield > 0;
    if (b.shield > 0) {
      const pulse = 1 + Math.sin(time * 7) * 0.04;
      rig.shieldMesh.scale.setScalar(1.48 * pulse);
    }
    rig.speedRing.visible = b.superSpeed > 0;
    if (b.superSpeed > 0) {
      rig.speedRing.rotation.z = time * 6;
    }
  }

  public render(state: Scene3DFrame): void {
    const { width, height, laneWidth, cameraY, oceanY, time, levelBlend, bonusPhase, bonusProgress } = state;
    this.renderer.toneMappingExposure = 1.05 * state.brightness;

    const isStarfishUnder = bonusPhase === 'starfishEscape';
    const isDinoIsland = bonusPhase === 'dinoIsland';
    const isSnakeIsland = bonusPhase === 'snakeIsland';
    const isCelsiusCavern = bonusPhase === 'celsiusCavern';
    const isAlaska = bonusPhase === 'alaskaStage';
    const isWitchSwamp = bonusPhase === 'witchSwamp';
    const isDesert = bonusPhase === 'desertStage';
    const isCloudAscent = bonusPhase === 'cloudAscent';
    const isIsland = isDinoIsland || isSnakeIsland || isCelsiusCavern || isAlaska || isWitchSwamp || isDesert;
    const isAdventure = isStarfishUnder || isIsland || isCloudAscent;
    const isUnderwater =
      bonusPhase === 'gearing' || bonusPhase === 'swimming' || bonusPhase === 'victory' || isStarfishUnder;

    // Theme interpolation
    const i0 = Math.max(0, Math.floor(levelBlend));
    const t = Math.max(0, levelBlend - i0);
    const a = getLevelConfig(i0 + 1);
    const b = getLevelConfig(i0 + 2);
    _tmpColor.set(a.skyTop).lerp(_tmpColor2.set(b.skyTop), t);
    let topHex = `#${_tmpColor.getHexString()}`;
    _tmpColor.set(a.skyMid).lerp(_tmpColor2.set(b.skyMid), t);
    let midHex = `#${_tmpColor.getHexString()}`;
    _tmpColor.set(a.skyBottom).lerp(_tmpColor2.set(b.skyBottom), t);
    let botHex = `#${_tmpColor.getHexString()}`;

    const prevGroundMap = this.islandGrassMat.map;
    if (isDinoIsland) {
      // Natural Earth tropical daylight (Costa Rica / Jurassic coastal valley)
      topHex = '#2B6CB0';
      midHex = '#7AB8D9';
      botHex = '#DCEAE6';
      this.islandGrassMat.map = this.biomeGroundMaps.grass;
      this.islandGrassMat.color.set('#A8C48E');
      this.mountainMat.color.set('#4E6359');
    } else if (isSnakeIsland) {
      // Golden-hour humid rainforest (Amazon canopy mist)
      topHex = '#2C5F6E';
      midHex = '#7DA29E';
      botHex = '#E5DEC5';
      this.islandGrassMat.map = this.biomeGroundMaps.grass;
      this.islandGrassMat.color.set('#8DA870');
      this.mountainMat.color.set('#465A4E');
    } else if (isCelsiusCavern) {
      // Crisp mountain valley canyon & granite clearing
      topHex = '#3E658C';
      midHex = '#8DA9BE';
      botHex = '#E3D6C3';
      this.islandGrassMat.map = this.biomeGroundMaps.soil;
      this.islandGrassMat.color.set('#C8B8A2');
      this.mountainMat.color.set('#6E6A63');
    } else if (isAlaska) {
      // Real Arctic glacial daylight
      topHex = '#3A6EA5';
      midHex = '#A8CAE4';
      botHex = '#EBF2F7';
      this.islandGrassMat.map = this.biomeGroundMaps.snow;
      this.islandGrassMat.color.set('#F4F8FC');
      this.mountainMat.color.set('#7E95A8');
    } else if (isWitchSwamp) {
      // Realistic misty dawn bayou wetlands (muted fog & mossy soil)
      topHex = '#3A4A4D';
      midHex = '#6C7D78';
      botHex = '#B8C2B0';
      this.islandGrassMat.map = this.biomeGroundMaps.mud;
      this.islandGrassMat.color.set('#8C947C');
      this.mountainMat.color.set('#424E48');
    } else if (isDesert) {
      // Real Sahara golden ochre dunes & dry desert sky
      topHex = '#2E6FA8';
      midHex = '#8FB7D4';
      botHex = '#EEDCB8';
      this.islandGrassMat.map = this.biomeGroundMaps.sand;
      this.islandGrassMat.color.set('#DFC08E');
      this.mountainMat.color.set('#A68560');
    } else if (isCloudAscent) {
      const p = Math.max(0, Math.min(1, state.adventure ? state.adventure.scrollY / 2400 : 0));
      topHex = p > 0.55 ? '#0F172A' : '#0EA5E9';
      midHex = p > 0.55 ? '#312E81' : '#7DD3FC';
      botHex = p > 0.55 ? '#4F46E5' : '#E0F2FE';
    }
    if (this.islandGrassMat.map !== prevGroundMap) {
      this.islandGrassMat.needsUpdate = true;
    }

    this.updateSkyGradient(topHex, midHex, botHex, isUnderwater);

    // Adjust lights smoothly for photorealistic real-Earth illumination
    if (isUnderwater) {
      this.hemiLight.color.set('#67E8F9');
      this.hemiLight.groundColor.set('#0E7490');
      this.hemiLight.intensity = 1.35;
      this.keyLight.color.set('#E0F2FE');
      this.keyLight.intensity = 1.6;
      this.rimLight.color.set('#34D399');
    } else if (isDinoIsland) {
      this.hemiLight.color.set('#CFE5F5');
      this.hemiLight.groundColor.set('#3D5432');
      this.hemiLight.intensity = 1.15;
      this.keyLight.color.set('#FFF4DC');
      this.keyLight.intensity = 2.15;
      this.rimLight.color.set('#B6D8E8');
    } else if (isSnakeIsland) {
      this.hemiLight.color.set('#E8DFC8');
      this.hemiLight.groundColor.set('#384B2A');
      this.hemiLight.intensity = 1.1;
      this.keyLight.color.set('#FFE6C2');
      this.keyLight.intensity = 2.05;
      this.rimLight.color.set('#D4D8C0');
    } else if (isCelsiusCavern) {
      this.hemiLight.color.set('#C9D9E8');
      this.hemiLight.groundColor.set('#4E4438');
      this.hemiLight.intensity = 1.05;
      this.keyLight.color.set('#FFF0D4');
      this.keyLight.intensity = 2.0;
      this.rimLight.color.set('#BFD1DE');
    } else if (isAlaska) {
      this.hemiLight.color.set('#D8E8F5');
      this.hemiLight.groundColor.set('#8DA8BF');
      this.hemiLight.intensity = 1.28;
      this.keyLight.color.set('#FFFDF8');
      this.keyLight.intensity = 2.2;
      this.rimLight.color.set('#AED3ED');
    } else if (isWitchSwamp) {
      this.hemiLight.color.set('#B2C0B8');
      this.hemiLight.groundColor.set('#2F3A26');
      this.hemiLight.intensity = 1.02;
      this.keyLight.color.set('#E8E4D2');
      this.keyLight.intensity = 1.55;
      this.rimLight.color.set('#9DB0A2');
    } else if (isDesert) {
      this.hemiLight.color.set('#D4E6F4');
      this.hemiLight.groundColor.set('#A37D4C');
      this.hemiLight.intensity = 1.18;
      this.keyLight.color.set('#FFF3D6');
      this.keyLight.intensity = 2.35;
      this.rimLight.color.set('#FBBF24');
    } else {
      this.hemiLight.color.set(levelBlend > 9 ? '#818CF8' : '#DCEEFF');
      this.hemiLight.groundColor.set(levelBlend > 9 ? '#312E81' : '#3B6E8C');
      this.hemiLight.intensity = 1.08;
      this.keyLight.color.set('#FFF3DC');
      this.keyLight.intensity = levelBlend > 9 ? 1.45 : 2.05;
      this.rimLight.color.set(levelBlend > 9 ? '#C084FC' : '#BAE6FD');
    }

    // Toggle sky vs underwater vs island decor (ocean only stays visible on Level 1 or during bonus dive/splash/exit)
    const showBonusOcean =
      bonusPhase === 'diving' || bonusPhase === 'splash' || bonusPhase === 'ascending';
    const oceanFade = showBonusOcean ? 1 : isAdventure ? 0 : Math.max(0, 1 - levelBlend / 0.8);
    const showSkyOcean = !isUnderwater && !isIsland && oceanFade > 0.02;
    this.underwaterGroup.visible = isUnderwater;
    this.islandGroundGroup.visible = isIsland;
    this.oceanMesh.visible = showSkyOcean;
    this.sunMesh.visible = !isUnderwater && (isDinoIsland || isCloudAscent || THREE.MathUtils.lerp(a.sunOpacity, b.sunOpacity, t) > 0.08);
    const cloudSpaceStars = isCloudAscent ? Math.max(0, Math.min(1, ((state.adventure?.scrollY ?? 0) - 900) / 1400)) : 0;
    const starOpacity = isUnderwater ? 0 : isCloudAscent ? cloudSpaceStars : isIsland ? 0 : THREE.MathUtils.lerp(a.starsOpacity, b.starsOpacity, t);
    (this.starField.material as THREE.MeshBasicMaterial).opacity = starOpacity;
    this.starField.visible = starOpacity > 0.04;

    const baseCamY = (cameraY + height * 0.45) * S;
    const aspect = Math.max(0.45, width / height);
    const skyCamZ = aspect < 0.72 ? 31 : 27;

    if (isUnderwater) {
      // Animate sun-dappled underwater caustics, swaying seaweed & rising bubbles
      this.causticsTex.offset.set(time * 0.04, Math.sin(time * 0.4) * 0.04);
      this.skyCloudsGroup.visible = false;
      for (let i = 0; i < this.seaweeds.length; i += 1) {
        this.seaweeds[i].rotation.z = Math.sin(time * 2.2 + i * 0.9) * 0.16;
      }
      for (let i = 0; i < this.bubbleSeeds.length; i += 1) {
        const bs = this.bubbleSeeds[i];
        const by = (((bs.y + time * bs.spd) + 12) % 24) - 12;
        _tmpVec.set(bs.x + Math.sin(time * 1.6 + i) * 0.35, by, bs.z);
        _tmpScale.setScalar(bs.r * (0.85 + Math.sin(time * 3 + i) * 0.15));
        _tmpMatrix.compose(_tmpVec, _tmpQuat, _tmpScale);
        this.underwaterBubbles.setMatrixAt(i, _tmpMatrix);
      }
      this.underwaterBubbles.instanceMatrix.needsUpdate = true;
    } else {
      // Natural ocean bump & shimmer scrolling
      this.oceanMap.offset.set(time * 0.025, time * 0.014);
      this.oceanBump.offset.set(-time * 0.04, time * 0.022);

      // Drift soft cumulus clouds behind the scene (fade out in deep space)
      const cloudVis = levelBlend < 10.5 && !isWitchSwamp && !isCelsiusCavern;
      this.skyCloudsGroup.visible = cloudVis;
      if (cloudVis) {
        for (const cs of this.skyCloudSeeds) {
          const cx = (((cs.baseX + time * cs.spd) + 26) % 52) - 26;
          cs.sprite.position.set(cx, baseCamY + cs.relY, cs.z);
        }
      }

      // Sun position
      this.sunMesh.position.set(-7.5, baseCamY + 9.5, -24);
      this.starField.position.set(0, baseCamY, 0);

      // Update featured Solar System body in backdrop (Levels 11+)
      const bodyType = levelBlend >= 9.4 ? getLevelConfig(Math.round(levelBlend) + 1).featuredBody : 'none';
      if (bodyType !== this.activeSolarBody) {
        this.activeSolarBody = bodyType;
        this.solarBodyGroup.clear();
        if (bodyType !== 'none') {
          this.solarBodyGroup.add(buildSolarBody3D(bodyType));
        }
      }
      this.solarBodyGroup.visible = bodyType !== 'none';
      this.solarBodyGroup.position.set(5.5, baseCamY + 5.5, -26);
      this.solarBodyGroup.rotation.y = time * 0.22;

      // Animate 3D Ocean Surface waves below (fades and drops away once you pass Level 1)
      if (showSkyOcean) {
        const oceanMat = this.oceanMesh.material as THREE.MeshPhysicalMaterial;
        oceanMat.opacity = 0.92 * oceanFade;
        const oPos = this.oceanMesh.geometry.attributes.position;
        for (let i = 0; i < oPos.count; i += 1) {
          const bx = this.oceanBasePos[i * 3];
          const bz = this.oceanBasePos[i * 3 + 2];
          const wave = Math.sin(bx * 0.34 + time * 2.8) * 0.45 + Math.cos(bz * 0.42 + time * 2.2) * 0.3;
          oPos.setY(i, wave);
        }
        oPos.needsUpdate = true;
        this.oceanMesh.geometry.computeVertexNormals();
        const oceanDrop = showBonusOcean ? 0 : Math.max(0, levelBlend) * 14;
        this.oceanMesh.position.set(0, this.toWorldY(oceanY) - 0.8 - oceanDrop, 0);
      }
    }

    // Update splash crown animation (on dive impact AND when bursting back out of the ocean!)
    const showExitSplash = bonusPhase === 'ascending' && bonusProgress > 0.18 && bonusProgress < 0.72;
    if (bonusPhase === 'splash' || showExitSplash) {
      const p = showExitSplash ? (bonusProgress - 0.18) / 0.54 : bonusProgress;
      this.splashCrown.visible = true;
      this.splashRing.visible = true;
      const sx = this.toWorldX(state.bird.x, laneWidth);
      const sy = this.toWorldY(oceanY);
      this.splashCrown.position.set(sx, sy + 1.2 + Math.sin(p * Math.PI) * 1.4, 0);
      this.splashCrown.scale.set(0.7 + p * 1.8, 0.4 + Math.sin(p * Math.PI) * 1.5, 0.7 + p * 1.8);
      (this.splashCrown.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p * 1.05);

      this.splashRing.position.set(sx, sy + 0.1, 0);
      this.splashRing.scale.setScalar(0.6 + p * 3.8);
      (this.splashRing.material as THREE.MeshBasicMaterial).opacity = Math.max(0, 1 - p);
    } else {
      this.splashCrown.visible = false;
      this.splashRing.visible = false;
    }

    // Update primary 2D bird + diving gear cutscene animation!
    const diveTilt =
      bonusPhase === 'diving'
        ? Math.sin(time * 16) * 0.16
        : bonusPhase === 'drying'
          ? Math.sin(time * 36) * 0.18 + 1.35
          : 0;
    let divingGoggles = false;
    let gogglesOffset = 0;
    let snorkelOffset = 0;
    if (bonusPhase === 'gearing') {
      divingGoggles = true;
      const gp = Math.min(1, Math.max(0, (bonusProgress - 0.12) / 0.42));
      gogglesOffset = Math.pow(1 - gp, 3);
      const sp = Math.min(1, Math.max(0, (bonusProgress - 0.42) / 0.42));
      snorkelOffset = Math.pow(1 - sp, 3);
    } else if (bonusPhase === 'swimming' || bonusPhase === 'victory') {
      divingGoggles = true;
    }
    this.updateBirdRig(this.birdRig, state.bird, laneWidth, time, isUnderwater, {
      divingGoggles,
      gogglesOffset,
      snorkelOffset,
      diveTilt,
    });

    // Multiplayer partner crisp 2D bird + 3D braided golden-coral rope!
    if (state.partnerBird) {
      if (!this.partnerRig) {
        this.partnerRig = this.createBirdSprite2D();
        this.scene.add(this.partnerRig.root);
      }
      this.partnerRig.root.visible = true;
      this.updateBirdRig(this.partnerRig, state.partnerBird, laneWidth, time, false);

      // Build/update dynamic curved 3D rope connecting P1 and P2
      if (this.ropeMesh) {
        this.scene.remove(this.ropeMesh);
        this.ropeMesh.geometry.dispose();
        this.ropeMesh = null;
      }
      const p0 = this.birdRig.root.position;
      const p1 = this.partnerRig.root.position;
      const mid = _tmpVec2.copy(p0).add(p1).multiplyScalar(0.5);
      const tension = state.ropeTension ?? 0;
      mid.y -= Math.max(0.05, (1 - tension) * 1.45);
      const ropeCurve = new THREE.QuadraticBezierCurve3(p0.clone(), mid.clone(), p1.clone());
      if (!this.ropeMat) {
        this.ropeMat = new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.45, metalness: 0.15 });
      }
      this.ropeMat.color.set(tension > 0.72 ? '#FB7185' : '#FDE047');
      this.ropeMat.emissive.set(tension > 0.72 ? '#E11D48' : '#CA8A04');
      this.ropeMat.emissiveIntensity = tension > 0.72 ? 0.55 : 0.2;
      this.ropeMesh = new THREE.Mesh(new THREE.TubeGeometry(ropeCurve, 16, 0.16, 8, false), this.ropeMat);
      this.scene.add(this.ropeMesh);
    } else {
      if (this.partnerRig) this.partnerRig.root.visible = false;
      if (this.ropeMesh) this.ropeMesh.visible = false;
    }

    // Sync sky entities (hidden during underwater swimming & adventure stages)
    const showSkyEntities = !isUnderwater && !isAdventure;
    this.syncMap(
      this.platformMeshes,
      showSkyEntities ? state.platforms.filter((p) => !p.broken) : [],
      (p) => buildPlatform3D(p.kind, p.planetVariant, p.w * S, p.hasSpring),
      (mesh, p) => {
        mesh.position.set(this.toWorldX(p.x, laneWidth), this.toWorldY(p.y + p.h * 0.5), 0);
        const bounce = 1 + Math.sin(p.bounceAnim * Math.PI) * 0.22;
        mesh.scale.set(bounce, 1 - Math.sin(p.bounceAnim * Math.PI) * 0.18, bounce);
      }
    );

    this.syncMap(
      this.candyMeshes,
      showSkyEntities ? state.candies.filter((c) => !c.collected) : [],
      (c) => buildCandy3D(c.kind, c.rainbow),
      (mesh, c) => {
        mesh.position.set(this.toWorldX(c.x, laneWidth), this.toWorldY(c.y) + Math.sin(time * 3.4 + c.phase) * 0.22, 0.2);
        mesh.rotation.y = time * 2.1 + c.phase;
        if (c.rainbow) {
          const halo = mesh.getObjectByName('rainbowHalo');
          if (halo) {
            halo.rotation.z = time * 4;
            const mat = (halo as THREE.Mesh).material as THREE.MeshBasicMaterial;
            mat.color.setHSL((time * 0.6 + c.phase) % 1, 0.95, 0.62);
          }
        }
      }
    );

    this.syncMap(
      this.coinMeshes,
      showSkyEntities ? state.coins.filter((c) => !c.collected) : [],
      () => buildCoin3D(),
      (mesh, c) => {
        mesh.position.set(this.toWorldX(c.x, laneWidth), this.toWorldY(c.y) + Math.sin(time * 4 + c.phase) * 0.18, 0.1);
        mesh.rotation.y = time * 3.6 + c.phase;
      }
    );

    this.syncMap(
      this.starMeshes,
      showSkyEntities ? state.stars.filter((st) => !st.collected) : [],
      () => buildStar3D(),
      (mesh, st) => {
        mesh.position.set(this.toWorldX(st.x, laneWidth), this.toWorldY(st.y) + Math.sin(time * 3.8 + st.phase) * 0.26, 0.35);
        mesh.rotation.y = time * 2.8 + st.phase;
        const pulse = 1 + Math.sin(time * 5 + st.phase) * 0.12;
        mesh.scale.setScalar(pulse);
        const r = mesh.getObjectByName('starRing');
        if (r) r.rotation.z = -time * 3;
      }
    );

    this.syncMap(
      this.hazardMeshes,
      showSkyEntities ? state.hazards.filter((h) => !h.defeated) : [],
      (h) => buildHazard3D(h.kind),
      (mesh, h) => {
        mesh.position.set(this.toWorldX(h.x, laneWidth), this.toWorldY(h.y), 0.2);
        mesh.rotation.y = h.kind === 'meteor' ? time * 2.5 : h.dir >= 0 ? 0.55 : -0.55;
        if (h.kind === 'meteor') mesh.rotation.z = time * 3.1;
      }
    );

    // Sync underwater super-ugly 3D sea monsters & bubble shots
    const activeMonsters = isUnderwater ? state.monsters.filter((m) => !m.defeated) : [];
    const seenMonsterIds = new Set<number>();
    for (const m of activeMonsters) {
      seenMonsterIds.add(m.id);
      let rig = this.monsterRigs.get(m.id);
      if (!rig) {
        rig = buildSeaMonster3D(m.kind);
        this.monsterRigs.set(m.id, rig);
        this.scene.add(rig.root);
      }
      rig.root.position.set(
        this.toWorldX(m.x, laneWidth),
        this.toWorldY(m.y) + Math.sin(time * 3.2 + m.phase) * 0.25,
        0.2
      );
      rig.root.rotation.y = -0.52 + Math.sin(time * 2 + m.phase) * 0.12;
      rig.root.rotation.z = Math.sin(time * 3.8 + m.phase) * 0.08;
      if (rig.jaw) {
        rig.jaw.rotation.x = Math.abs(Math.sin(time * 5 + m.phase)) * 0.35;
      }
      if (rig.lure) {
        rig.lure.rotation.z = Math.sin(time * 4.5 + m.phase) * 0.22;
      }
      for (let ti = 0; ti < rig.tentacles.length; ti += 1) {
        rig.tentacles[ti].rotation.z = Math.sin(time * 6 + ti * 1.1 + m.phase) * 0.28;
      }
      if (m.hitFlash > 0.05) {
        rig.bodyMat.emissive.set('#FFFFFF');
        rig.bodyMat.emissiveIntensity = m.hitFlash * 1.1;
        rig.root.scale.setScalar(1.16);
      } else {
        rig.bodyMat.emissiveIntensity = 0.16;
        rig.root.scale.setScalar(1);
      }
      const pct = Math.max(0.02, m.hp / m.maxHp);
      rig.hpBarFill.scale.x = pct;
      rig.hpBarFill.position.x = -(1 - pct) * 0.81;
      (rig.hpBarFill.material as THREE.MeshBasicMaterial).color.set(
        pct > 0.55 ? '#4ADE80' : pct > 0.28 ? '#FACC15' : '#EF4444'
      );
    }
    for (const [id, rig] of this.monsterRigs.entries()) {
      if (!seenMonsterIds.has(id)) {
        this.scene.remove(rig.root);
        this.monsterRigs.delete(id);
      }
    }

    // Sync bubble torpedo shots
    const activeShots = isUnderwater ? state.shots : [];
    const seenShotIds = new Set<number>();
    for (const sh of activeShots) {
      seenShotIds.add(sh.id);
      let mesh = this.shotMeshes.get(sh.id);
      if (!mesh) {
        mesh = new THREE.Mesh(this.shotGeo, this.shotMat);
        this.shotMeshes.set(sh.id, mesh);
        this.scene.add(mesh);
      }
      mesh.position.set(this.toWorldX(sh.x, laneWidth), this.toWorldY(sh.y), 0.3);
      mesh.scale.setScalar(1 + Math.sin(time * 18 + sh.id) * 0.14);
    }
    for (const [id, mesh] of this.shotMeshes.entries()) {
      if (!seenShotIds.has(id)) {
        this.scene.remove(mesh);
        this.shotMeshes.delete(id);
      }
    }

    // Sync adventure stage 3D entities (Starfish, Maps, Squids, Tentacles, Dinos, T-Rex, Giant Birds, Snakes, Boitatá, Trees, Vines, Safes, Checkpoints, Clouds)
    const adv = isAdventure ? state.adventure : null;
    const seenAdvIds = new Set<number>();
    if (adv) {
      for (const ent of adv.entities) {
        seenAdvIds.add(ent.id);
        let entry = this.adventureMeshes.get(ent.id);
        if (
          entry &&
          (entry.kind !== ent.kind ||
            ((ent.kind === 'safe' || ent.kind === 'checkpoint' || ent.kind === 'hiddenGate') &&
              entry.active !== ent.active) ||
            (ent.kind === 'hiddenGate' && entry.revealed !== ent.revealed))
        ) {
          this.scene.remove(entry.mesh);
          this.adventureMeshes.delete(ent.id);
          entry = undefined;
        }
        if (!entry) {
          let mesh: THREE.Group;
          let squid: SquidRig3D | undefined;
          if (ent.kind === 'starfish') mesh = buildStarfishPad3D(false);
          else if (ent.kind === 'brokenStar') mesh = buildStarfishPad3D(true);
          else if (ent.kind === 'map') mesh = buildMapScroll3D();
          else if (ent.kind === 'miniMonster') mesh = buildMiniChaser3D(ent.color ?? '#38BDF8');
          else if (ent.kind === 'giantSquid') {
            squid = buildSquid3D(false);
            mesh = squid.root;
          } else if (ent.kind === 'babySquid') {
            squid = buildSquid3D(true);
            mesh = squid.root;
          } else if (ent.kind === 'squidTentacle') mesh = buildSquidTentacleHand3D();
          else if (ent.kind === 'babyDino') mesh = buildDino3D('baby');
          else if (ent.kind === 'trex') mesh = buildDino3D('trex');
          else if (ent.kind === 'giantBird') mesh = buildGiantBird3D();
          else if (ent.kind === 'giantSnake') mesh = buildSnake3D(false);
          else if (ent.kind === 'boitata') mesh = buildSnake3D(true);
          else if (ent.kind === 'tree') mesh = buildJungleTree3D();
          else if (ent.kind === 'vine') mesh = buildVine3D();
          else if (ent.kind === 'safe') mesh = buildRobotSafe3D(Boolean(ent.active), ent.color ?? '#38BDF8');
          else if (ent.kind === 'checkpoint') mesh = buildCheckpointFlag3D(Boolean(ent.active));
          else if (ent.kind === 'portal') mesh = buildIslandPortal3D();
          else if (ent.kind === 'hunterKid') mesh = buildHunterKid3D();
          else if (ent.kind === 'giantGoose') mesh = buildGiantGoose3D();
          else if (ent.kind === 'caveArch') mesh = buildCaveArch3D();
          else if (ent.kind === 'celsius') mesh = buildCelsiusFox3D();
          else if (ent.kind === 'iceCube') mesh = buildIceCube3D();
          else if (ent.kind === 'snowman') mesh = buildLivingSnowman3D();
          else if (ent.kind === 'polarBear') mesh = buildPolarBear3D();
          else if (ent.kind === 'frozenCaveman') mesh = buildFrozenCaveman3D();
          else if (ent.kind === 'alligator') mesh = buildAlligator3D();
          else if (ent.kind === 'kidWitch') mesh = buildKidWitch3D();
          else if (ent.kind === 'witchHouse') mesh = buildWitchHouse3D();
          else if (ent.kind === 'witchRemote') mesh = buildWitchRemote3D();
          else if (ent.kind === 'hiddenGate') mesh = buildHiddenGate3D(Boolean(ent.revealed), Boolean(ent.active));
          else if (ent.kind === 'cactus') mesh = buildDesertCactus3D();
          else if (ent.kind === 'cluePaper') mesh = buildCluePaper3D(ent.clueDigit ?? 1, ent.clueIndex ?? 0);
          else mesh = buildPlatform3D('cloud', 'earth', (ent.w ?? 96) * S, false);

          entry = { mesh, kind: ent.kind, active: ent.active, revealed: ent.revealed, squid };
          this.adventureMeshes.set(ent.id, entry);
          this.scene.add(mesh);
        }

        const ph = ent.phase ?? 0;
        const wx = this.toWorldX(ent.x, laneWidth);
        const wy = this.toWorldY(ent.y);
        entry.mesh.position.set(
          wx,
          wy,
          ent.kind === 'tree' || ent.kind === 'caveArch' || ent.kind === 'witchHouse' || ent.kind === 'cactus'
            ? -0.9
            : ent.kind === 'vine'
              ? 0.35
              : 0.25
        );

        if (
          ent.kind === 'brokenStar' ||
          ent.kind === 'map' ||
          ent.kind === 'iceCube' ||
          ent.kind === 'witchRemote' ||
          ent.kind === 'cluePaper'
        ) {
          entry.mesh.position.y += Math.sin(time * 3.8 + ph) * 0.24;
          entry.mesh.rotation.y =
            ent.kind === 'cluePaper' ? Math.sin(time * 2.2 + ph) * 0.45 : time * 2.5 + ph;
        } else if (ent.kind === 'celsius') {
          // Celsius's TWO tails spin fast like a helicopter so he can fly!
          const rotor = entry.mesh.getObjectByName('tailsRotor');
          if (rotor) rotor.rotation.z = time * 18;
          const lLeg = entry.mesh.getObjectByName('legL');
          const rLeg = entry.mesh.getObjectByName('legR');
          if (lLeg) lLeg.rotation.x = Math.sin(time * 12) * 0.5;
          if (rLeg) rLeg.rotation.x = -Math.sin(time * 12) * 0.5;
          entry.mesh.rotation.y = (ent.dir ?? 1) >= 0 ? 0.35 : -0.35;
          entry.mesh.position.y += Math.sin(time * 6 + ph) * 0.22;
        } else if (ent.kind === 'giantGoose') {
          entry.mesh.rotation.y = (ent.dir ?? 1) >= 0 ? 0.12 : Math.PI - 0.12;
          const wl = entry.mesh.getObjectByName('wingL');
          const wr = entry.mesh.getObjectByName('wingR');
          const flap = Math.sin(time * 12 + ph) * 0.45;
          if (wl) wl.rotation.x = flap;
          if (wr) wr.rotation.x = -flap;
        } else if (ent.kind === 'snowman') {
          entry.mesh.position.y += Math.abs(Math.sin(time * 5 + ph)) * 0.42;
          entry.mesh.rotation.z = Math.sin(time * 4) * 0.1;
        } else if (ent.kind === 'kidWitch') {
          entry.mesh.position.y += Math.sin(time * 3.4 + ph) * 0.4;
          entry.mesh.rotation.y = (ent.dir ?? 1) >= 0 ? 0.15 : Math.PI - 0.15;
        } else if (ent.kind === 'hunterKid' || ent.kind === 'polarBear' || ent.kind === 'alligator') {
          entry.mesh.rotation.y = (ent.dir ?? 1) >= 0 ? 0.15 : Math.PI - 0.15;
        } else if (ent.kind === 'starfish') {
          entry.mesh.rotation.y = time * 0.8 + ph;
          const bScale = 1 + Math.sin(time * 4 + ph) * 0.08;
          entry.mesh.scale.set(bScale, 1, bScale);
        } else if (entry.kind === 'squidTentacle') {
          entry.mesh.rotation.z = Math.sin(time * 4.5 + ph) * 0.38;
        } else if (entry.kind === 'vine') {
          entry.mesh.rotation.z = Math.sin(time * 2.2 + ph) * 0.34;
        } else if (entry.kind === 'giantBird') {
          entry.mesh.rotation.y = (ent.dir ?? 1) >= 0 ? 0.15 : Math.PI - 0.15;
          const wl = entry.mesh.getObjectByName('wingL');
          const wr = entry.mesh.getObjectByName('wingR');
          const flap = Math.sin(time * 10 + ph) * 0.48;
          if (wl) wl.rotation.x = flap;
          if (wr) wr.rotation.x = -flap;
        } else if (ent.kind === 'babyDino' || ent.kind === 'trex' || ent.kind === 'giantSnake' || ent.kind === 'boitata') {
          entry.mesh.rotation.y = (ent.dir ?? 1) >= 0 ? 0.12 : Math.PI - 0.12;
          if (ent.kind === 'boitata') {
            entry.mesh.position.y += Math.sin(time * 4 + ph) * 0.28;
          }
        } else if (ent.kind === 'miniMonster') {
          entry.mesh.rotation.z = Math.sin(time * 7 + ph) * 0.15;
        } else if (ent.kind === 'portal') {
          entry.mesh.scale.setScalar(1 + Math.sin(time * 3) * 0.05);
        }
        if (entry.squid) {
          for (let ti = 0; ti < entry.squid.tentacles.length; ti += 1) {
            entry.squid.tentacles[ti].rotation.z = Math.sin(time * 5.2 + ti * 0.9 + ph) * 0.34;
          }
          entry.mesh.position.y += Math.sin(time * 2.6 + ph) * 0.32;
        }
      }
    }
    for (const [id, entry] of this.adventureMeshes.entries()) {
      if (!seenAdvIds.has(id)) {
        this.scene.remove(entry.mesh);
        this.adventureMeshes.delete(id);
      }
    }

    // Sync friendly classic toy hero robots unlocked from safes
    const seenRobotIds = new Set<number>();
    if (adv) {
      for (const rb of adv.robots) {
        seenRobotIds.add(rb.id);
        let mesh = this.robotMeshes.get(rb.id);
        if (!mesh) {
          mesh = buildHeroRobot3D(rb.color);
          this.robotMeshes.set(rb.id, mesh);
          this.scene.add(mesh);
        }
        mesh.position.set(this.toWorldX(rb.x, laneWidth), this.toWorldY(rb.y) + Math.sin(time * 5 + rb.id) * 0.2, 0.55);
        mesh.rotation.y = Math.sin(time * 2 + rb.id) * 0.22;
      }
    }
    for (const [id, mesh] of this.robotMeshes.entries()) {
      if (!seenRobotIds.has(id)) {
        this.scene.remove(mesh);
        this.robotMeshes.delete(id);
      }
    }

    // Robot zap beam visual
    if (adv?.beamTarget) {
      const posAttr = this.beamLine.geometry.attributes.position as THREE.BufferAttribute;
      posAttr.setXYZ(0, this.toWorldX(adv.beamTarget.fromX, laneWidth), this.toWorldY(adv.beamTarget.fromY), 0.7);
      posAttr.setXYZ(1, this.toWorldX(adv.beamTarget.x, laneWidth), this.toWorldY(adv.beamTarget.y), 0.7);
      posAttr.needsUpdate = true;
      this.beamLine.visible = true;
    } else {
      this.beamLine.visible = false;
    }

    // Slightly soften 2D bird opacity when hiding safely inside a 3D tree canopy
    const hideOpacity = adv?.isHiding ? 0.56 : 1;
    this.birdRig.mat.opacity = hideOpacity;

    // Sync 3D particle bursts
    const pCount = Math.min(this.MAX_PARTICLES, state.particles.length);
    this.particleMesh.count = pCount;
    for (let i = 0; i < pCount; i += 1) {
      const pt = state.particles[i];
      const alpha = Math.max(0.01, pt.life / Math.max(0.01, pt.maxLife));
      _tmpVec.set(this.toWorldX(pt.x, laneWidth), this.toWorldY(pt.y), pt.z ?? 0.5);
      _tmpScale.setScalar(Math.max(0.05, (pt.size / 6.5) * alpha));
      _tmpMatrix.compose(_tmpVec, _tmpQuat, _tmpScale);
      this.particleMesh.setMatrixAt(i, _tmpMatrix);
      this.particleMesh.setColorAt(i, _tmpColor.set(pt.color));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;

    // Cinematic smooth camera positioning
    const birdPos = this.birdRig.root.position;
    let targetCamX = 0;
    let targetCamY = baseCamY;
    let targetCamZ = skyCamZ;
    let lookX = 0;
    let lookY = baseCamY;

    if (bonusPhase === 'gearing') {
      // Close-up zoom for goggles & snorkel cutscene!
      targetCamX = birdPos.x + 1.4;
      targetCamY = birdPos.y + 0.3;
      targetCamZ = 8.4;
      lookX = birdPos.x;
      lookY = birdPos.y + 0.2;
    } else if (bonusPhase === 'swimming' || bonusPhase === 'victory') {
      targetCamX = 0;
      targetCamY = 0;
      targetCamZ = aspect < 0.72 ? 34 : 26;
      lookX = 0;
      lookY = 0;
    } else if (isAdventure) {
      targetCamX = 0;
      targetCamY = isIsland ? Math.max(-1.5, Math.min(9.5, birdPos.y + 1.8)) : 0;
      targetCamZ = aspect < 0.72 ? 35 : 28;
      lookX = 0;
      lookY = isIsland ? Math.max(-2, Math.min(9.0, birdPos.y + 1.3)) : 0;
    } else if (bonusPhase === 'diving') {
      targetCamX = birdPos.x * 0.3;
      targetCamY = Math.max(this.toWorldY(oceanY) + 5.5, birdPos.y - 1.5);
      targetCamZ = 24;
      lookX = birdPos.x * 0.25;
      lookY = birdPos.y - 2.5;
    } else if (bonusPhase === 'splash') {
      targetCamX = birdPos.x * 0.2;
      targetCamY = this.toWorldY(oceanY) + 3.2;
      targetCamZ = 18;
      lookX = birdPos.x * 0.35;
      lookY = this.toWorldY(oceanY) + 0.8;
    } else if (bonusPhase === 'ascending') {
      targetCamX = birdPos.x * 0.25;
      targetCamY = Math.max(this.toWorldY(oceanY) + 4.5, birdPos.y + 1.5);
      targetCamZ = 22;
      lookX = birdPos.x * 0.2;
      lookY = birdPos.y + 0.6;
    } else if (bonusPhase === 'drying') {
      targetCamX = birdPos.x * 0.85;
      targetCamY = birdPos.y + 0.4;
      targetCamZ = 13.5;
      lookX = birdPos.x;
      lookY = birdPos.y + 0.2;
    } else if (state.isTitleDemo) {
      targetCamX = Math.sin(time * 0.4) * 2.2;
      targetCamY = baseCamY + 0.5;
      targetCamZ = skyCamZ - 2;
      lookX = 0;
      lookY = baseCamY;
    }

    const dampK = bonusPhase === 'gearing' ? 0.14 : 0.12;
    this.camPos.x += (targetCamX - this.camPos.x) * dampK;
    this.camPos.y += (targetCamY - this.camPos.y) * dampK;
    this.camPos.z += (targetCamZ - this.camPos.z) * dampK;
    this.camLook.x += (lookX - this.camLook.x) * dampK;
    this.camLook.y += (lookY - this.camLook.y) * dampK;

    this.camera.position.set(
      this.camPos.x + state.shakeX * 0.06,
      this.camPos.y + state.shakeY * 0.06,
      this.camPos.z
    );
    const speedRatio = Math.min(1, Math.hypot(state.bird.vx, state.bird.vy) / 850);
    const targetFov = 46 + speedRatio * 7.5;
    if (Math.abs(this.camera.fov - targetFov) > 0.05) {
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 4.5, 0.016);
      this.camera.updateProjectionMatrix();
    }
    _tmpEuler.set(0, 0, 0);
    this.camera.lookAt(this.camLook.x, this.camLook.y, 0);

    this.renderer.render(this.scene, this.camera);
  }

  private syncMap<T extends { id: number }>(
    map: Map<number, THREE.Group>,
    items: T[],
    create: (item: T) => THREE.Group,
    update: (mesh: THREE.Group, item: T) => void
  ): void {
    const seen = new Set<number>();
    for (const item of items) {
      seen.add(item.id);
      let mesh = map.get(item.id);
      if (!mesh) {
        mesh = create(item);
        map.set(item.id, mesh);
        this.scene.add(mesh);
      }
      update(mesh, item);
    }
    for (const [id, mesh] of map.entries()) {
      if (!seen.has(id)) {
        this.scene.remove(mesh);
        map.delete(id);
      }
    }
  }

  public dispose(): void {
    this.birdRig.texture.dispose();
    this.birdRig.mat.dispose();
    if (this.partnerRig) {
      this.partnerRig.texture.dispose();
      this.partnerRig.mat.dispose();
    }
    this.oceanMap.dispose();
    this.oceanBump.dispose();
    this.causticsTex.dispose();
    this.skyTex.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
