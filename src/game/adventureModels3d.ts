import * as THREE from 'three';

import {
  createBarkTextures,
  createFeatherBumpTexture,
  createFoliageTextures,
  createFurTextures,
  createReptileScaleTextures,
  createRockTextures,
  createSnowTexture,
  createWoodPlankTexture,
} from './realTextures';

const GEO_SPHERE = new THREE.SphereGeometry(1, 16, 14);
const GEO_CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
const GEO_CONE = new THREE.ConeGeometry(1, 2, 12);
const GEO_BOX = new THREE.BoxGeometry(1, 1, 1);

interface EarthTexCache {
  bark: ReturnType<typeof createBarkTextures>;
  foliage: ReturnType<typeof createFoliageTextures>;
  scales: ReturnType<typeof createReptileScaleTextures>;
  fur: ReturnType<typeof createFurTextures>;
  rock: ReturnType<typeof createRockTextures>;
  wood: THREE.CanvasTexture;
  snow: THREE.CanvasTexture;
  featherBump: THREE.CanvasTexture;
}

let earthCache: EarthTexCache | null = null;
function getEarthTex(): EarthTexCache {
  if (!earthCache) {
    earthCache = {
      bark: createBarkTextures(4),
      foliage: createFoliageTextures(4),
      scales: createReptileScaleTextures(4),
      fur: createFurTextures(4),
      rock: createRockTextures(4),
      wood: createWoodPlankTexture(4),
      snow: createSnowTexture(4),
      featherBump: createFeatherBumpTexture(4),
    };
  }
  return earthCache;
}

function makeEye(r = 0.22, pupilColor = '#111827'): THREE.Group {
  const g = new THREE.Group();
  const white = new THREE.Mesh(
    GEO_SPHERE,
    new THREE.MeshPhysicalMaterial({
      color: '#F8F7F2',
      roughness: 0.08,
      clearcoat: 1.0,
      clearcoatRoughness: 0.04,
    })
  );
  white.scale.setScalar(r);
  const pupil = new THREE.Mesh(
    GEO_SPHERE,
    new THREE.MeshPhysicalMaterial({
      color: pupilColor,
      roughness: 0.04,
      clearcoat: 1.0,
      clearcoatRoughness: 0.02,
    })
  );
  pupil.scale.setScalar(r * 0.54);
  pupil.position.set(0, 0, r * 0.68);
  const glint = new THREE.Mesh(
    GEO_SPHERE,
    new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
  );
  glint.scale.setScalar(r * 0.18);
  glint.position.set(r * 0.2, r * 0.22, r * 1.04);
  g.add(white, pupil, glint);
  return g;
}

export function buildStarfishPad3D(broken = false): THREE.Group {
  const g = new THREE.Group();
  const color = broken ? '#FBBF24' : '#FB7185';
  const accent = broken ? '#FEF08A' : '#FDE047';
  const mat = new THREE.MeshStandardMaterial({
    color,
    emissive: broken ? '#D97706' : '#E11D48',
    emissiveIntensity: broken ? 0.45 : 0.25,
    roughness: 0.42,
    metalness: broken ? 0.25 : 0.05,
  });
  const dotMat = new THREE.MeshStandardMaterial({
    color: accent,
    roughness: 0.3,
    emissive: accent,
    emissiveIntensity: 0.25,
  });

  const center = new THREE.Mesh(GEO_SPHERE, mat);
  center.scale.set(broken ? 0.58 : 0.85, broken ? 0.26 : 0.42, broken ? 0.58 : 0.85);
  g.add(center);

  const arms = broken ? 4 : 5;
  for (let i = 0; i < arms; i += 1) {
    const a = (i / 5) * Math.PI * 2;
    const arm = new THREE.Mesh(GEO_CONE, mat);
    const len = broken ? (i === 1 ? 0.55 : 0.95) : 1.35;
    arm.scale.set(broken ? 0.28 : 0.42, len * 0.55, broken ? 0.2 : 0.3);
    arm.rotation.z = a - Math.PI / 2;
    arm.position.set(
      Math.cos(a) * len * 0.62,
      broken ? Math.sin(a) * len * 0.62 : 0.05,
      broken ? 0 : Math.sin(a) * 0.45
    );
    if (!broken) {
      arm.rotation.set(Math.PI / 2, 0, -a + Math.PI / 2);
      arm.position.set(Math.cos(a) * 0.92, 0, Math.sin(a) * 0.62);
    }
    g.add(arm);

    const dot = new THREE.Mesh(GEO_SPHERE, dotMat);
    dot.scale.setScalar(broken ? 0.1 : 0.14);
    dot.position.set(
      broken ? Math.cos(a) * 0.52 : Math.cos(a) * 0.88,
      broken ? Math.sin(a) * 0.52 : 0.24,
      broken ? 0.2 : Math.sin(a) * 0.58
    );
    g.add(dot);
  }

  if (!broken) {
    // Soft cute bounce glow ring underneath
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.18, 0.09, 8, 22),
      new THREE.MeshBasicMaterial({ color: '#FDE047', transparent: true, opacity: 0.72 })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.y = -0.18;
    g.add(ring);
  } else {
    // Cracked seam line for broken starfish collectible
    const crack = new THREE.Mesh(
      GEO_BOX,
      new THREE.MeshBasicMaterial({ color: '#78350F' })
    );
    crack.scale.set(0.08, 0.9, 0.35);
    crack.rotation.z = 0.5;
    crack.position.set(0.18, 0.12, 0.12);
    g.add(crack);
  }

  return g;
}

export function buildMapScroll3D(): THREE.Group {
  const g = new THREE.Group();
  const paperMat = new THREE.MeshStandardMaterial({
    color: '#FEF3C7',
    emissive: '#F59E0B',
    emissiveIntensity: 0.22,
    roughness: 0.72,
  });
  const woodMat = new THREE.MeshStandardMaterial({ color: '#92400E', roughness: 0.65 });
  const ribbonMat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.4 });

  const sheet = new THREE.Mesh(GEO_BOX, paperMat);
  sheet.scale.set(1.1, 0.86, 0.12);
  g.add(sheet);

  for (const sy of [-0.46, 0.46]) {
    const roll = new THREE.Mesh(GEO_CYL, woodMat);
    roll.scale.set(0.14, 1.32, 0.14);
    roll.rotation.z = Math.PI / 2;
    roll.position.y = sy;
    g.add(roll);
  }

  // Painted map trail & red X
  const xMat = new THREE.MeshBasicMaterial({ color: '#DC2626' });
  const x1 = new THREE.Mesh(GEO_BOX, xMat);
  x1.scale.set(0.32, 0.08, 0.06);
  x1.rotation.z = 0.78;
  x1.position.set(0.2, 0.1, 0.08);
  const x2 = x1.clone();
  x2.rotation.z = -0.78;
  g.add(x1, x2);

  const seal = new THREE.Mesh(GEO_SPHERE, ribbonMat);
  seal.scale.set(0.18, 0.18, 0.1);
  seal.position.set(-0.24, -0.18, 0.08);
  g.add(seal);

  return g;
}

export interface SquidRig3D {
  root: THREE.Group;
  tentacles: THREE.Object3D[];
}

export function buildSquid3D(isBaby: boolean): SquidRig3D {
  const g = new THREE.Group();
  const s = isBaby ? 0.62 : 1.48;
  const bodyColor = isBaby ? '#8D6E8F' : '#583A5E';
  const finColor = isBaby ? '#C08497' : '#8C4E63';
  const tex = getEarthTex();
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex.scales.map,
    bumpMap: tex.scales.bumpMap,
    bumpScale: 0.04,
    color: bodyColor,
    roughness: 0.18,
    metalness: 0.06,
    clearcoat: 0.9,
    clearcoatRoughness: 0.12,
  });
  const finMat = new THREE.MeshPhysicalMaterial({
    color: finColor,
    roughness: 0.24,
    clearcoat: 0.7,
  });

  // Squid mantle dome + cute pointed top
  const head = new THREE.Mesh(GEO_SPHERE, mat);
  head.scale.set(1.05 * s, 1.35 * s, 0.95 * s);
  head.position.y = 0.8 * s;
  g.add(head);

  const cap = new THREE.Mesh(GEO_CONE, finMat);
  cap.scale.set(1.25 * s, 0.85 * s, 0.45 * s);
  cap.position.y = 1.65 * s;
  g.add(cap);

  for (const sx of [-1, 1]) {
    const fin = new THREE.Mesh(GEO_CONE, finMat);
    fin.scale.set(0.45 * s, 0.9 * s, 0.18 * s);
    fin.rotation.z = sx * -1.1;
    fin.position.set(sx * 0.92 * s, 1.55 * s, 0);
    g.add(fin);
  }

  // Big cute expressive eyes
  const eL = makeEye(0.32 * s);
  eL.position.set(-0.42 * s, 0.5 * s, 0.82 * s);
  const eR = makeEye(0.32 * s);
  eR.position.set(0.42 * s, 0.5 * s, 0.82 * s);
  g.add(eL, eR);

  // Cute rosy cheeks
  const cheekMat = new THREE.MeshBasicMaterial({ color: '#FB7185' });
  for (const sx of [-0.66, 0.66]) {
    const ch = new THREE.Mesh(GEO_SPHERE, cheekMat);
    ch.scale.set(0.16 * s, 0.1 * s, 0.1 * s);
    ch.position.set(sx * s, 0.22 * s, 0.78 * s);
    g.add(ch);
  }

  // Waving 3D curved tentacles
  const tentacles: THREE.Object3D[] = [];
  const tCount = isBaby ? 5 : 6;
  for (let i = 0; i < tCount; i += 1) {
    const tg = new THREE.Group();
    const spread = ((i / (tCount - 1)) - 0.5) * 1.55 * s;
    tg.position.set(spread, -0.1 * s, Math.sin(i * 1.3) * 0.25 * s);
    const seg1 = new THREE.Mesh(GEO_CYL, i % 2 === 0 ? mat : finMat);
    seg1.scale.set(0.18 * s, 1.2 * s, 0.18 * s);
    seg1.position.y = -0.6 * s;
    const tip = new THREE.Mesh(GEO_CONE, finMat);
    tip.scale.set(0.2 * s, 0.65 * s, 0.2 * s);
    tip.rotation.z = Math.PI;
    tip.position.y = -1.4 * s;
    tg.add(seg1, tip);
    g.add(tg);
    tentacles.push(tg);
  }

  return { root: g, tentacles };
}

export function buildSquidTentacleHand3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex.scales.map,
    bumpMap: tex.scales.bumpMap,
    bumpScale: 0.05,
    color: '#6A4C6E',
    roughness: 0.22,
    clearcoat: 0.85,
  });
  const suckerMat = new THREE.MeshStandardMaterial({ color: '#D8C7A8', roughness: 0.52 });

  // Reaching wrist stalk
  const stalk = new THREE.Mesh(GEO_CYL, mat);
  stalk.scale.set(0.32, 2.2, 0.32);
  stalk.position.y = 1.0;
  g.add(stalk);

  // Palm & 3 playful curved grabbing fingers (squid claw/hand)
  const palm = new THREE.Mesh(GEO_SPHERE, mat);
  palm.scale.set(0.55, 0.48, 0.38);
  palm.position.y = 2.15;
  g.add(palm);

  for (let i = -1; i <= 1; i += 1) {
    const f = new THREE.Mesh(GEO_CONE, mat);
    f.scale.set(0.18, 0.72, 0.18);
    f.rotation.z = i * -0.42;
    f.position.set(i * 0.38, 2.7, 0);
    g.add(f);
  }

  for (let k = 0; k < 3; k += 1) {
    const cup = new THREE.Mesh(GEO_SPHERE, suckerMat);
    cup.scale.setScalar(0.13);
    cup.position.set(0, 0.55 + k * 0.55, 0.28);
    g.add(cup);
  }

  return g;
}

export function buildMiniChaser3D(colorHex = '#38BDF8'): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.18,
    roughness: 0.35,
  });
  const body = new THREE.Mesh(GEO_SPHERE, mat);
  body.scale.set(0.75, 0.68, 0.7);
  g.add(body);

  const eL = makeEye(0.2);
  eL.position.set(-0.26, 0.16, 0.55);
  const eR = makeEye(0.2);
  eR.position.set(0.26, 0.16, 0.55);
  g.add(eL, eR);

  const finMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.4 });
  for (const sx of [-1, 1]) {
    const fin = new THREE.Mesh(GEO_CONE, finMat);
    fin.scale.set(0.2, 0.42, 0.14);
    fin.rotation.z = sx * -1.3;
    fin.position.set(sx * 0.75, 0, 0);
    g.add(fin);
  }
  const crest = new THREE.Mesh(GEO_CONE, finMat);
  crest.scale.set(0.18, 0.36, 0.18);
  crest.position.set(0, 0.74, 0);
  g.add(crest);

  return g;
}

export function buildDino3D(kind: 'baby' | 'trex'): THREE.Group {
  const g = new THREE.Group();
  const s = kind === 'trex' ? 1.28 : 0.72;
  const color = kind === 'trex' ? '#4F5D3B' : '#667D4B';
  const bellyColor = kind === 'trex' ? '#C7B88A' : '#B9C49E';
  const spikeColor = kind === 'trex' ? '#6D4C34' : '#7D6A4A';
  const tex = getEarthTex();

  const bodyMat = new THREE.MeshStandardMaterial({
    map: tex.scales.map,
    bumpMap: tex.scales.bumpMap,
    bumpScale: 0.09,
    color,
    roughness: 0.72,
    metalness: 0.04,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    map: tex.scales.map,
    bumpMap: tex.scales.bumpMap,
    bumpScale: 0.04,
    color: bellyColor,
    roughness: 0.8,
  });
  const spikeMat = new THREE.MeshStandardMaterial({
    map: tex.rock.map,
    color: spikeColor,
    roughness: 0.65,
  });

  // Muscular realistic dino torso
  const torso = new THREE.Mesh(GEO_SPHERE, bodyMat);
  torso.scale.set(1.0 * s, 0.85 * s, 0.78 * s);
  torso.position.set(0, 0.9 * s, 0);
  torso.castShadow = true;
  g.add(torso);

  const belly = new THREE.Mesh(GEO_SPHERE, bellyMat);
  belly.scale.set(0.68 * s, 0.62 * s, 0.5 * s);
  belly.position.set(0.22 * s, 0.75 * s, 0.34 * s);
  g.add(belly);

  // Cute big dino head & snout
  const head = new THREE.Mesh(GEO_BOX, bodyMat);
  head.scale.set(1.1 * s, 0.78 * s, 0.78 * s);
  head.position.set(0.75 * s, 1.55 * s, 0);
  g.add(head);

  // Goofy happy teeth
  const toothMat = new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.25 });
  for (let i = 0; i < 3; i += 1) {
    const t = new THREE.Mesh(GEO_CONE, toothMat);
    t.scale.set(0.08 * s, 0.16 * s, 0.08 * s);
    t.rotation.z = Math.PI;
    t.position.set((0.88 + i * 0.18) * s, 1.15 * s, 0.25 * s);
    g.add(t);
  }

  // Big friendly cartoon eye
  const eye = makeEye(0.22 * s);
  eye.position.set(0.68 * s, 1.72 * s, 0.38 * s);
  g.add(eye);

  // Tail
  const tail = new THREE.Mesh(GEO_CONE, bodyMat);
  tail.scale.set(0.36 * s, 1.45 * s, 0.34 * s);
  tail.rotation.z = 1.25;
  tail.position.set(-1.15 * s, 0.72 * s, 0);
  g.add(tail);

  // Back spikes
  for (let i = 0; i < 4; i += 1) {
    const sp = new THREE.Mesh(GEO_CONE, spikeMat);
    sp.scale.set(0.16 * s, 0.28 * s, 0.16 * s);
    sp.position.set((-0.7 + i * 0.38) * s, (1.45 + (i === 3 ? 0.48 : 0.12)) * s, 0);
    g.add(sp);
  }

  // Stubby legs & cute tiny T-Rex arms
  for (const lz of [-0.34, 0.34]) {
    const leg = new THREE.Mesh(GEO_CYL, bodyMat);
    leg.scale.set(0.24 * s, 0.65 * s, 0.24 * s);
    leg.position.set(-0.08 * s, 0.32 * s, lz * s);
    g.add(leg);
  }
  const arm = new THREE.Mesh(GEO_BOX, bodyMat);
  arm.scale.set(0.36 * s, 0.16 * s, 0.16 * s);
  arm.position.set(0.75 * s, 0.95 * s, 0.42 * s);
  arm.rotation.z = -0.35;
  g.add(arm);

  return g;
}

export function buildGiantBird3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const mat = new THREE.MeshStandardMaterial({
    color: '#6E4C32',
    bumpMap: tex.featherBump,
    bumpScale: 0.08,
    roughness: 0.74,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: '#4A311F',
    bumpMap: tex.featherBump,
    bumpScale: 0.07,
    roughness: 0.78,
  });
  const beakMat = new THREE.MeshStandardMaterial({ color: '#D4A039', roughness: 0.34, metalness: 0.06 });

  const body = new THREE.Mesh(GEO_SPHERE, mat);
  body.scale.set(1.05, 0.68, 0.72);
  g.add(body);

  const beak = new THREE.Mesh(GEO_CONE, beakMat);
  beak.scale.set(0.28, 0.72, 0.28);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(1.25, 0.08, 0);
  g.add(beak);

  const eye = makeEye(0.2);
  eye.position.set(0.55, 0.25, 0.56);
  g.add(eye);

  const leftWing = new THREE.Mesh(GEO_BOX, wingMat);
  leftWing.name = 'wingL';
  leftWing.scale.set(1.1, 0.16, 1.55);
  leftWing.position.set(-0.1, 0.2, 0.92);
  const rightWing = leftWing.clone();
  rightWing.name = 'wingR';
  rightWing.position.z = -0.92;
  g.add(leftWing, rightWing);

  return g;
}

export function buildSnake3D(isBoitata: boolean): THREE.Group {
  const g = new THREE.Group();
  const count = isBoitata ? 7 : 5;
  const s = isBoitata ? 1.18 : 0.78;
  const baseColor = isBoitata ? '#2B3A26' : '#4E5B32';
  const accentColor = isBoitata ? '#EA580C' : '#A89756';
  const tex = getEarthTex();

  const bodyMat = new THREE.MeshPhysicalMaterial({
    map: tex.scales.map,
    bumpMap: tex.scales.bumpMap,
    bumpScale: 0.1,
    color: baseColor,
    emissive: isBoitata ? '#9A3412' : '#000000',
    emissiveIntensity: isBoitata ? 0.32 : 0,
    roughness: 0.36,
    clearcoat: 0.55,
    clearcoatRoughness: 0.25,
  });
  const glowMat = new THREE.MeshStandardMaterial({
    color: accentColor,
    emissive: isBoitata ? '#F97316' : '#000000',
    emissiveIntensity: isBoitata ? 0.75 : 0,
    roughness: isBoitata ? 0.24 : 0.48,
  });

  for (let i = 0; i < count; i += 1) {
    const seg = new THREE.Mesh(GEO_SPHERE, i === 0 ? bodyMat : i % 2 === 0 ? bodyMat : glowMat);
    const r = (0.72 - i * 0.06) * s;
    seg.scale.set(r * 1.15, r * 0.95, r);
    seg.position.set((count * 0.5 - i) * 0.78 * s, 0.65 * s + Math.sin(i * 1.1) * 0.3 * s, 0);
    g.add(seg);

    if (isBoitata && i > 0) {
      // Iconic Brazilian folklore Boitatá golden flames along its back!
      const flame = new THREE.Mesh(GEO_CONE, glowMat);
      flame.scale.set(0.26 * s, 0.65 * s, 0.26 * s);
      flame.position.set(seg.position.x, seg.position.y + r + 0.22 * s, 0);
      g.add(flame);
    }
  }

  // Head eyes & forked tongue
  const headX = count * 0.5 * 0.78 * s;
  const eye = makeEye(0.24 * s, isBoitata ? '#FEF08A' : '#0F172A');
  eye.position.set(headX + 0.22 * s, 0.92 * s, 0.52 * s);
  g.add(eye);

  const tongue = new THREE.Mesh(
    GEO_BOX,
    new THREE.MeshBasicMaterial({ color: '#EF4444' })
  );
  tongue.scale.set(0.65 * s, 0.09 * s, 0.12 * s);
  tongue.position.set(headX + 0.85 * s, 0.58 * s, 0);
  g.add(tongue);

  return g;
}

export function buildJungleTree3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const trunkMat = new THREE.MeshStandardMaterial({
    map: tex.bark.map,
    bumpMap: tex.bark.bumpMap,
    bumpScale: 0.16,
    color: '#A98E76',
    roughness: 0.94,
  });
  const leafMat1 = new THREE.MeshStandardMaterial({
    map: tex.foliage.map,
    bumpMap: tex.foliage.bumpMap,
    bumpScale: 0.18,
    color: '#5F7E56',
    roughness: 0.86,
  });
  const leafMat2 = new THREE.MeshStandardMaterial({
    map: tex.foliage.map,
    bumpMap: tex.foliage.bumpMap,
    bumpScale: 0.18,
    color: '#73955E',
    roughness: 0.82,
  });
  const leafMat3 = new THREE.MeshStandardMaterial({
    map: tex.foliage.map,
    bumpMap: tex.foliage.bumpMap,
    bumpScale: 0.16,
    color: '#8CAB6B',
    roughness: 0.78,
  });
  const vineMat = new THREE.MeshStandardMaterial({
    map: tex.bark.map,
    bumpMap: tex.bark.bumpMap,
    bumpScale: 0.08,
    color: '#4F6332',
    roughness: 0.84,
  });

  // Broad buttress roots grounded flush
  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const root = new THREE.Mesh(GEO_CONE, trunkMat);
    root.scale.set(0.42, 1.35, 0.36);
    root.position.set(Math.cos(a) * 0.62, 0.48, Math.sin(a) * 0.62);
    root.rotation.z = Math.cos(a) * -0.55;
    root.rotation.x = Math.sin(a) * 0.55;
    root.castShadow = true;
    root.receiveShadow = true;
    g.add(root);
  }

  // Towering thick trunk
  const trunk = new THREE.Mesh(GEO_CYL, trunkMat);
  trunk.scale.set(0.72, 6.2, 0.72);
  trunk.position.y = 3.1;
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  g.add(trunk);

  // Huge 4-layer lush natural 3D foliage canopy
  const canopy1 = new THREE.Mesh(GEO_SPHERE, leafMat1);
  canopy1.scale.set(3.2, 1.95, 2.5);
  canopy1.position.set(0, 6.5, 0);
  canopy1.castShadow = true;
  canopy1.receiveShadow = true;
  const canopy2 = new THREE.Mesh(GEO_SPHERE, leafMat2);
  canopy2.scale.set(2.35, 1.65, 2.1);
  canopy2.position.set(-1.75, 5.85, 0.35);
  canopy2.castShadow = true;
  const canopy3 = new THREE.Mesh(GEO_SPHERE, leafMat2);
  canopy3.scale.set(2.3, 1.6, 2.0);
  canopy3.position.set(1.8, 5.95, -0.25);
  canopy3.castShadow = true;
  const canopy4 = new THREE.Mesh(GEO_SPHERE, leafMat3);
  canopy4.scale.set(1.9, 1.35, 1.75);
  canopy4.position.set(0.15, 7.65, 0.25);
  canopy4.castShadow = true;
  g.add(canopy1, canopy2, canopy3, canopy4);

  // Hanging natural liana vines (cipós) dangling right from the big tree branches
  for (const [vx, vh] of [
    [-2.05, 3.6],
    [2.1, 4.1],
  ] as const) {
    const miniVine = new THREE.Mesh(GEO_CYL, vineMat);
    miniVine.scale.set(0.08, vh, 0.08);
    miniVine.position.set(vx, 5.5 - vh * 0.5, 0.45);
    g.add(miniVine);
  }

  // Subtle earthy mossy "hide" ring hint on the ground
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.75, 0.06, 8, 22),
    new THREE.MeshBasicMaterial({ color: '#9FC47E', transparent: true, opacity: 0.38 })
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = 0.14;
  g.add(ring);

  return g;
}

export function buildVine3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const vineMat = new THREE.MeshStandardMaterial({
    map: tex.bark.map,
    bumpMap: tex.bark.bumpMap,
    bumpScale: 0.09,
    color: '#5D6C3A',
    roughness: 0.85,
  });
  const leafMat = new THREE.MeshStandardMaterial({
    map: tex.foliage.map,
    bumpMap: tex.foliage.bumpMap,
    bumpScale: 0.08,
    color: '#7EA35D',
    roughness: 0.78,
  });

  const rope = new THREE.Mesh(GEO_CYL, vineMat);
  rope.scale.set(0.14, 6.8, 0.14);
  rope.position.y = -3.4;
  g.add(rope);

  for (let i = 0; i < 6; i += 1) {
    const lf = new THREE.Mesh(GEO_CONE, leafMat);
    lf.scale.set(0.32, 0.62, 0.14);
    lf.rotation.z = i % 2 === 0 ? 1.1 : -1.1;
    lf.position.set(i % 2 === 0 ? 0.3 : -0.3, -0.9 - i * 1.05, 0);
    g.add(lf);
  }

  const grip = new THREE.Mesh(GEO_SPHERE, new THREE.MeshBasicMaterial({ color: '#FACC15' }));
  grip.scale.setScalar(0.32);
  grip.position.y = -6.7;
  g.add(grip);

  return g;
}

export function buildRobotSafe3D(unlocked: boolean, accent = '#38BDF8'): THREE.Group {
  const g = new THREE.Group();
  const metalMat = new THREE.MeshStandardMaterial({
    color: unlocked ? '#22C55E' : '#475569',
    metalness: 0.75,
    roughness: 0.26,
  });
  const goldMat = new THREE.MeshStandardMaterial({
    color: '#FACC15',
    metalness: 0.85,
    roughness: 0.2,
    emissive: '#B45309',
    emissiveIntensity: 0.22,
  });

  const body = new THREE.Mesh(GEO_BOX, metalMat);
  body.scale.set(1.9, 1.9, 1.5);
  body.position.y = 0.95;
  g.add(body);

  const frame = new THREE.Mesh(GEO_BOX, goldMat);
  frame.scale.set(2.05, 0.22, 1.62);
  frame.position.y = 1.9;
  g.add(frame);

  // Vault dial wheel
  const dial = new THREE.Mesh(
    new THREE.TorusGeometry(0.42, 0.08, 8, 16),
    goldMat
  );
  dial.position.set(0, 1.0, 0.8);
  g.add(dial);

  const statusLight = new THREE.Mesh(
    GEO_SPHERE,
    new THREE.MeshBasicMaterial({ color: unlocked ? '#4ADE80' : accent })
  );
  statusLight.scale.setScalar(0.24);
  statusLight.position.set(0, 2.25, 0);
  g.add(statusLight);

  return g;
}

export function buildHeroRobot3D(accent = '#38BDF8'): THREE.Group {
  const g = new THREE.Group();
  const armorMat = new THREE.MeshStandardMaterial({
    color: accent,
    metalness: 0.65,
    roughness: 0.24,
  });
  const whiteMat = new THREE.MeshStandardMaterial({
    color: '#F1F5F9',
    metalness: 0.35,
    roughness: 0.32,
  });
  const glowMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });

  // Classic toy hero robot torso
  const torso = new THREE.Mesh(GEO_BOX, whiteMat);
  torso.scale.set(1.05, 1.05, 0.78);
  g.add(torso);

  const chestBadge = new THREE.Mesh(GEO_BOX, armorMat);
  chestBadge.scale.set(0.55, 0.42, 0.14);
  chestBadge.position.set(0, 0.1, 0.44);
  g.add(chestBadge);

  // Head + visor + antenna
  const head = new THREE.Mesh(GEO_BOX, armorMat);
  head.scale.set(0.82, 0.66, 0.7);
  head.position.y = 0.88;
  g.add(head);

  const visor = new THREE.Mesh(GEO_BOX, new THREE.MeshBasicMaterial({ color: '#0F172A' }));
  visor.scale.set(0.62, 0.22, 0.12);
  visor.position.set(0, 0.9, 0.35);
  g.add(visor);

  for (const sx of [-0.16, 0.16]) {
    const eye = new THREE.Mesh(GEO_SPHERE, glowMat);
    eye.scale.setScalar(0.08);
    eye.position.set(sx, 0.9, 0.42);
    g.add(eye);
  }

  const ant = new THREE.Mesh(GEO_CYL, armorMat);
  ant.scale.set(0.06, 0.42, 0.06);
  ant.position.y = 1.4;
  const ball = new THREE.Mesh(GEO_SPHERE, glowMat);
  ball.scale.setScalar(0.12);
  ball.position.y = 1.62;
  g.add(ant, ball);

  // Arms & jet boots
  for (const sx of [-0.72, 0.72]) {
    const arm = new THREE.Mesh(GEO_CYL, armorMat);
    arm.scale.set(0.18, 0.72, 0.18);
    arm.position.set(sx, 0.06, 0);
    g.add(arm);
  }
  const jet = new THREE.Mesh(GEO_CONE, new THREE.MeshBasicMaterial({ color: '#38BDF8' }));
  jet.scale.set(0.32, 0.62, 0.32);
  jet.rotation.z = Math.PI;
  jet.position.y = -0.78;
  g.add(jet);

  return g;
}

export function buildCheckpointFlag3D(active: boolean): THREE.Group {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(
    GEO_CYL,
    new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.7, roughness: 0.25 })
  );
  pole.scale.set(0.1, 3.0, 0.1);
  pole.position.y = 1.5;
  const flag = new THREE.Mesh(
    GEO_CONE,
    new THREE.MeshStandardMaterial({
      color: active ? '#4ADE80' : '#FACC15',
      emissive: active ? '#16A34A' : '#CA8A04',
      emissiveIntensity: active ? 0.55 : 0.2,
      roughness: 0.4,
    })
  );
  flag.scale.set(0.5, 1.35, 0.16);
  flag.rotation.z = -Math.PI / 2;
  flag.position.set(0.68, 2.55, 0);
  g.add(pole, flag);
  return g;
}

export function buildIslandPortal3D(): THREE.Group {
  const g = new THREE.Group();
  const arch = new THREE.Mesh(
    new THREE.TorusGeometry(2.2, 0.28, 10, 26, Math.PI),
    new THREE.MeshStandardMaterial({
      color: '#FDE047',
      emissive: '#F59E0B',
      emissiveIntensity: 0.45,
      metalness: 0.5,
      roughness: 0.25,
    })
  );
  g.add(arch);

  const glow = new THREE.Mesh(
    new THREE.CircleGeometry(1.9, 20, 0, Math.PI),
    new THREE.MeshBasicMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.5,
      side: THREE.DoubleSide,
    })
  );
  g.add(glow);
  return g;
}

// === NEW 3D HERO & WORLD MODELS ===

export function buildCelsiusFox3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const furMat = new THREE.MeshStandardMaterial({
    map: tex.fur.map,
    bumpMap: tex.fur.bumpMap,
    bumpScale: 0.09,
    color: '#C86428',
    roughness: 0.84,
  });
  const creamMat = new THREE.MeshStandardMaterial({
    map: tex.fur.map,
    bumpMap: tex.fur.bumpMap,
    bumpScale: 0.06,
    color: '#E8DEC8',
    roughness: 0.86,
  });
  const tunicMat = new THREE.MeshStandardMaterial({ color: '#2F6F8F', roughness: 0.82 });
  const featherMat = new THREE.MeshStandardMaterial({ color: '#D4A039', roughness: 0.65 });
  const clawMat = new THREE.MeshStandardMaterial({ color: '#EAE5D8', roughness: 0.25, metalness: 0.15 });
  const fireMat = new THREE.MeshBasicMaterial({ color: '#F59E0B' });

  // Upright running hero torso wearing good feathered tunic
  const torso = new THREE.Mesh(GEO_CYL, tunicMat);
  torso.scale.set(0.58, 1.05, 0.48);
  torso.position.y = 1.05;
  g.add(torso);

  const belt = new THREE.Mesh(GEO_BOX, featherMat);
  belt.scale.set(1.22, 0.16, 1.02);
  belt.position.y = 0.72;
  g.add(belt);

  // Cute fox head, snout & pointed ears
  const head = new THREE.Mesh(GEO_SPHERE, furMat);
  head.scale.set(0.76, 0.68, 0.7);
  head.position.y = 2.02;
  g.add(head);

  const muzzle = new THREE.Mesh(GEO_SPHERE, creamMat);
  muzzle.scale.set(0.46, 0.3, 0.45);
  muzzle.position.set(0, 1.88, 0.48);
  const nose = new THREE.Mesh(GEO_SPHERE, new THREE.MeshBasicMaterial({ color: '#0F172A' }));
  nose.scale.setScalar(0.11);
  nose.position.set(0, 1.94, 0.88);
  g.add(muzzle, nose);

  for (const sx of [-1, 1]) {
    const ear = new THREE.Mesh(GEO_CONE, furMat);
    ear.scale.set(0.24, 0.52, 0.2);
    ear.rotation.z = sx * -0.26;
    ear.position.set(sx * 0.46, 2.58, 0);
    g.add(ear);
  }

  // Headband with 2 bright friendly feathers
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.68, 0.08, 8, 18), featherMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 2.34;
  const f1 = new THREE.Mesh(GEO_CONE, new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.4 }));
  f1.scale.set(0.14, 0.58, 0.08);
  f1.rotation.z = -0.35;
  f1.position.set(-0.24, 2.75, -0.58);
  const f2 = new THREE.Mesh(GEO_CONE, new THREE.MeshStandardMaterial({ color: '#34D399', roughness: 0.4 }));
  f2.scale.set(0.14, 0.5, 0.08);
  f2.rotation.z = 0.25;
  f2.position.set(0.18, 2.7, -0.58);
  g.add(band, f1, f2);

  // Expressive eyes
  const eL = makeEye(0.19);
  eL.position.set(-0.26, 2.08, 0.58);
  const eR = makeEye(0.19);
  eR.position.set(0.26, 2.08, 0.58);
  g.add(eL, eR);

  // Arms with cute glowing fire claws
  for (const sx of [-1, 1]) {
    const arm = new THREE.Mesh(GEO_CYL, furMat);
    arm.scale.set(0.15, 0.65, 0.15);
    arm.rotation.z = sx * -0.5;
    arm.position.set(sx * 0.72, 1.25, 0.1);
    const claw = new THREE.Mesh(GEO_CONE, clawMat);
    claw.scale.set(0.1, 0.28, 0.1);
    claw.position.set(sx * 0.96, 1.0, 0.24);
    g.add(arm, claw);
  }

  // Running legs
  for (const sx of [-0.28, 0.28]) {
    const leg = new THREE.Mesh(GEO_CYL, furMat);
    leg.name = sx < 0 ? 'legL' : 'legR';
    leg.scale.set(0.18, 0.62, 0.18);
    leg.position.set(sx, 0.34, 0);
    g.add(leg);
  }

  // TWO SPINNING FLYING TAILS (named 'tailsRotor' so scene3d spins them smoothly!)
  const tailsRotor = new THREE.Group();
  tailsRotor.name = 'tailsRotor';
  tailsRotor.position.set(0, 0.95, -0.62);
  for (const s of [-1, 1]) {
    const tail = new THREE.Group();
    const tBody = new THREE.Mesh(GEO_CONE, furMat);
    tBody.scale.set(0.26, 1.15, 0.22);
    tBody.rotation.z = s * -1.1;
    tBody.position.set(s * 0.62, 0, -0.18);
    const tip = new THREE.Mesh(GEO_SPHERE, fireMat);
    tip.scale.setScalar(0.22);
    tip.position.set(s * 1.1, 0.2, -0.18);
    tail.add(tBody, tip);
    tailsRotor.add(tail);
  }
  g.add(tailsRotor);

  return g;
}

export function buildHunterKid3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const bodyMat = new THREE.MeshStandardMaterial({
    map: tex.fur.map,
    color: '#7C5333',
    roughness: 0.86,
  });
  const skinMat = new THREE.MeshStandardMaterial({ color: '#B57B4D', roughness: 0.68 });
  const bandMat = new THREE.MeshStandardMaterial({ color: '#8F2D24', roughness: 0.72 });

  const body = new THREE.Mesh(GEO_CYL, bodyMat);
  body.scale.set(0.52, 1.0, 0.42);
  body.position.y = 0.95;
  const head = new THREE.Mesh(GEO_SPHERE, skinMat);
  head.scale.setScalar(0.52);
  head.position.y = 1.85;
  const band = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.08, 8, 16), bandMat);
  band.rotation.x = Math.PI / 2;
  band.position.y = 2.02;
  const feather = new THREE.Mesh(GEO_CONE, new THREE.MeshStandardMaterial({ color: '#C9A24B', roughness: 0.62 }));
  feather.scale.set(0.12, 0.48, 0.08);
  feather.position.set(0, 2.38, -0.45);
  const eL = makeEye(0.12);
  eL.position.set(-0.18, 1.9, 0.42);
  const eR = makeEye(0.12);
  eR.position.set(0.18, 1.9, 0.42);

  // Wooden carved spear + curved bow
  const spear = new THREE.Mesh(
    GEO_CYL,
    new THREE.MeshStandardMaterial({ map: tex.bark.map, bumpMap: tex.bark.bumpMap, bumpScale: 0.05, color: '#78583E', roughness: 0.88 })
  );
  spear.scale.set(0.06, 1.9, 0.06);
  spear.rotation.z = -0.5;
  spear.position.set(0.7, 1.35, 0.25);
  const bow = new THREE.Mesh(
    new THREE.TorusGeometry(0.48, 0.05, 6, 14, Math.PI),
    new THREE.MeshStandardMaterial({ map: tex.bark.map, color: '#6E4C32', roughness: 0.85 })
  );
  bow.rotation.z = Math.PI / 2;
  bow.position.set(-0.68, 1.15, 0.28);

  g.add(body, head, band, feather, eL, eR, spear, bow);
  return g;
}

export function buildGiantGoose3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const whiteMat = new THREE.MeshStandardMaterial({
    color: '#EAE7DF',
    bumpMap: tex.featherBump,
    bumpScale: 0.06,
    roughness: 0.72,
  });
  const orangeMat = new THREE.MeshStandardMaterial({ color: '#C86C28', roughness: 0.44 });

  const body = new THREE.Mesh(GEO_SPHERE, whiteMat);
  body.scale.set(1.05, 0.85, 0.78);
  body.position.y = 0.95;
  const neck = new THREE.Mesh(GEO_CYL, whiteMat);
  neck.scale.set(0.26, 1.15, 0.26);
  neck.position.set(0.62, 1.65, 0);
  neck.rotation.z = -0.22;
  const head = new THREE.Mesh(GEO_SPHERE, whiteMat);
  head.scale.setScalar(0.38);
  head.position.set(0.78, 2.25, 0);
  const beak = new THREE.Mesh(GEO_CONE, orangeMat);
  beak.scale.set(0.18, 0.56, 0.2);
  beak.rotation.z = -Math.PI / 2;
  beak.position.set(1.22, 2.2, 0);
  const eye = makeEye(0.13);
  eye.position.set(0.92, 2.34, 0.26);
  const wl = new THREE.Mesh(GEO_BOX, whiteMat);
  wl.name = 'wingL';
  wl.scale.set(0.8, 0.16, 1.1);
  wl.position.set(-0.05, 1.15, 0.82);
  const wr = wl.clone();
  wr.name = 'wingR';
  wr.position.z = -0.82;
  g.add(body, neck, head, beak, eye, wl, wr);
  return g;
}

export function buildCaveArch3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const rockMat = new THREE.MeshStandardMaterial({
    map: tex.rock.map,
    bumpMap: tex.rock.bumpMap,
    bumpScale: 0.22,
    color: '#7A766F',
    roughness: 0.94,
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(3.2, 1.05, 10, 20, Math.PI), rockMat);
  arch.castShadow = true;
  arch.receiveShadow = true;
  g.add(arch);
  const dark = new THREE.Mesh(
    new THREE.CircleGeometry(2.6, 16, 0, Math.PI),
    new THREE.MeshBasicMaterial({ color: '#1C1917', side: THREE.DoubleSide })
  );
  dark.position.z = -0.3;
  g.add(dark);
  return g;
}

export function buildIceCube3D(): THREE.Group {
  const g = new THREE.Group();
  const iceMat = new THREE.MeshPhysicalMaterial({
    color: '#7DD3FC',
    emissive: '#0284C7',
    emissiveIntensity: 0.35,
    transparent: true,
    opacity: 0.85,
    roughness: 0.1,
    clearcoat: 1,
  });
  const cube = new THREE.Mesh(GEO_BOX, iceMat);
  cube.scale.setScalar(1.1);
  g.add(cube);
  const core = new THREE.Mesh(GEO_BOX, new THREE.MeshBasicMaterial({ color: '#E0F2FE' }));
  core.scale.setScalar(0.45);
  g.add(core);
  return g;
}

export function buildLivingSnowman3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const snowMat = new THREE.MeshStandardMaterial({
    map: tex.snow,
    color: '#F4F8FC',
    roughness: 0.86,
  });
  const scarfMat = new THREE.MeshStandardMaterial({ color: '#9E2A2B', roughness: 0.8 });
  const b1 = new THREE.Mesh(GEO_SPHERE, snowMat);
  b1.scale.setScalar(0.95);
  b1.position.y = 0.85;
  const b2 = new THREE.Mesh(GEO_SPHERE, snowMat);
  b2.scale.setScalar(0.7);
  b2.position.y = 1.95;
  const b3 = new THREE.Mesh(GEO_SPHERE, snowMat);
  b3.scale.setScalar(0.5);
  b3.position.y = 2.85;
  const hat = new THREE.Mesh(GEO_CYL, new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.5 }));
  hat.scale.set(0.42, 0.55, 0.42);
  hat.position.y = 3.4;
  const brim = new THREE.Mesh(GEO_CYL, new THREE.MeshStandardMaterial({ color: '#0F172A', roughness: 0.5 }));
  brim.scale.set(0.65, 0.08, 0.65);
  brim.position.y = 3.16;
  const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.12, 8, 16), scarfMat);
  scarf.rotation.x = Math.PI / 2;
  scarf.position.y = 2.42;
  const carrot = new THREE.Mesh(GEO_CONE, new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.4 }));
  carrot.scale.set(0.11, 0.5, 0.11);
  carrot.rotation.x = Math.PI / 2;
  carrot.position.set(0, 2.84, 0.6);
  const eL = makeEye(0.1);
  eL.position.set(-0.18, 2.98, 0.42);
  const eR = makeEye(0.1);
  eR.position.set(0.18, 2.98, 0.42);
  g.add(b1, b2, b3, hat, brim, scarf, carrot, eL, eR);
  return g;
}

export function buildPolarBear3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const furMat = new THREE.MeshStandardMaterial({
    map: tex.fur.map,
    bumpMap: tex.fur.bumpMap,
    bumpScale: 0.1,
    color: '#ECE9E1',
    roughness: 0.88,
  });
  const body = new THREE.Mesh(GEO_SPHERE, furMat);
  body.scale.set(1.25, 0.95, 0.95);
  body.position.y = 1.05;
  const head = new THREE.Mesh(GEO_SPHERE, furMat);
  head.scale.setScalar(0.68);
  head.position.set(1.05, 1.48, 0);
  const nose = new THREE.Mesh(GEO_SPHERE, new THREE.MeshBasicMaterial({ color: '#0F172A' }));
  nose.scale.setScalar(0.16);
  nose.position.set(1.68, 1.42, 0);
  const ear1 = new THREE.Mesh(GEO_SPHERE, furMat);
  ear1.scale.setScalar(0.2);
  ear1.position.set(0.9, 2.02, 0.36);
  const ear2 = ear1.clone();
  ear2.position.z = -0.36;
  const eye = makeEye(0.14);
  eye.position.set(1.38, 1.65, 0.38);
  g.add(body, head, nose, ear1, ear2, eye);
  return g;
}

export function buildFrozenCaveman3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const tunic = new THREE.Mesh(
    GEO_CYL,
    new THREE.MeshStandardMaterial({ map: tex.fur.map, color: '#6E4C30', roughness: 0.9 })
  );
  tunic.scale.set(0.62, 1.2, 0.5);
  tunic.position.y = 1.0;
  const head = new THREE.Mesh(GEO_SPHERE, new THREE.MeshStandardMaterial({ color: '#B57B4D', roughness: 0.68 }));
  head.scale.setScalar(0.55);
  head.position.y = 2.0;
  const beard = new THREE.Mesh(
    GEO_SPHERE,
    new THREE.MeshStandardMaterial({ map: tex.fur.map, bumpMap: tex.fur.bumpMap, bumpScale: 0.08, color: '#3F2D20', roughness: 0.94 })
  );
  beard.scale.set(0.5, 0.35, 0.35);
  beard.position.set(0, 1.72, 0.35);
  const iceBlock = new THREE.Mesh(
    GEO_BOX,
    new THREE.MeshPhysicalMaterial({
      color: '#BAE6FD',
      transparent: true,
      opacity: 0.42,
      roughness: 0.08,
      clearcoat: 1,
      depthWrite: false,
    })
  );
  iceBlock.scale.set(1.85, 2.95, 1.45);
  iceBlock.position.y = 1.48;
  g.add(tunic, head, beard, iceBlock);
  return g;
}

export function buildAlligator3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const mat = new THREE.MeshPhysicalMaterial({
    map: tex.scales.map,
    bumpMap: tex.scales.bumpMap,
    bumpScale: 0.12,
    color: '#344732',
    roughness: 0.34,
    clearcoat: 0.72,
    clearcoatRoughness: 0.22,
  });
  const belly = new THREE.MeshStandardMaterial({
    map: tex.scales.map,
    color: '#8D9564',
    roughness: 0.65,
  });
  const body = new THREE.Mesh(GEO_BOX, mat);
  body.scale.set(2.4, 0.68, 0.95);
  body.position.y = 0.5;
  body.castShadow = true;
  const snout = new THREE.Mesh(GEO_BOX, mat);
  snout.scale.set(1.25, 0.45, 0.72);
  snout.position.set(1.65, 0.48, 0);
  const jaw = new THREE.Mesh(GEO_BOX, belly);
  jaw.scale.set(1.1, 0.16, 0.65);
  jaw.position.set(1.65, 0.24, 0);
  const tail = new THREE.Mesh(GEO_CONE, mat);
  tail.scale.set(0.36, 1.5, 0.34);
  tail.rotation.z = Math.PI / 2;
  tail.position.set(-1.85, 0.48, 0);
  const eye = makeEye(0.16);
  eye.position.set(0.95, 0.95, 0.36);
  g.add(body, snout, jaw, tail, eye);
  return g;
}

export function buildKidWitch3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const robeMat = new THREE.MeshStandardMaterial({ color: '#3E2D45', roughness: 0.85 });
  const broom = new THREE.Mesh(
    GEO_CYL,
    new THREE.MeshStandardMaterial({ map: tex.bark.map, bumpMap: tex.bark.bumpMap, bumpScale: 0.06, color: '#6C4F35', roughness: 0.88 })
  );
  broom.scale.set(0.09, 2.8, 0.09);
  broom.rotation.z = Math.PI / 2;
  broom.position.y = 0.55;
  const bristles = new THREE.Mesh(GEO_CONE, new THREE.MeshStandardMaterial({ color: '#9E8550', roughness: 0.9 }));
  bristles.scale.set(0.36, 0.75, 0.36);
  bristles.rotation.z = Math.PI / 2;
  bristles.position.set(-1.55, 0.55, 0);
  const body = new THREE.Mesh(GEO_CONE, robeMat);
  body.scale.set(0.65, 1.35, 0.6);
  body.position.y = 1.25;
  const head = new THREE.Mesh(GEO_SPHERE, new THREE.MeshStandardMaterial({ color: '#FDE68A', roughness: 0.55 }));
  head.scale.setScalar(0.46);
  head.position.y = 2.08;
  const hatBrim = new THREE.Mesh(GEO_CYL, robeMat);
  hatBrim.scale.set(0.75, 0.08, 0.75);
  hatBrim.position.y = 2.42;
  const hatTop = new THREE.Mesh(GEO_CONE, robeMat);
  hatTop.scale.set(0.45, 0.95, 0.45);
  hatTop.position.y = 2.95;
  const eL = makeEye(0.11);
  eL.position.set(-0.16, 2.1, 0.38);
  const eR = makeEye(0.11);
  eR.position.set(0.16, 2.1, 0.38);
  g.add(broom, bristles, body, head, hatBrim, hatTop, eL, eR);
  return g;
}

export function buildWitchHouse3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const wood = new THREE.MeshStandardMaterial({
    map: tex.wood,
    bumpMap: tex.bark.bumpMap,
    bumpScale: 0.08,
    color: '#9C8A78',
    roughness: 0.9,
  });
  const roof = new THREE.MeshStandardMaterial({
    map: tex.rock.map,
    bumpMap: tex.rock.bumpMap,
    bumpScale: 0.14,
    color: '#485046',
    roughness: 0.88,
  });
  const base = new THREE.Mesh(GEO_BOX, wood);
  base.scale.set(3.2, 2.8, 2.4);
  base.position.y = 1.4;
  base.castShadow = true;
  base.receiveShadow = true;
  const top = new THREE.Mesh(GEO_CONE, roof);
  top.scale.set(2.8, 2.6, 2.2);
  top.position.y = 3.8;
  top.castShadow = true;
  const win = new THREE.Mesh(GEO_BOX, new THREE.MeshBasicMaterial({ color: '#FDE68A' }));
  win.scale.set(0.68, 0.68, 0.14);
  win.position.set(-0.7, 1.75, 1.24);
  const door = new THREE.Mesh(
    GEO_BOX,
    new THREE.MeshStandardMaterial({ map: tex.wood, color: '#6E4A2E', roughness: 0.85 })
  );
  door.scale.set(0.85, 1.45, 0.16);
  door.position.set(0.65, 0.72, 1.24);
  g.add(base, top, win, door);
  return g;
}

export function buildWitchRemote3D(): THREE.Group {
  const g = new THREE.Group();
  const body = new THREE.Mesh(
    GEO_BOX,
    new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.5, roughness: 0.28 })
  );
  body.scale.set(0.72, 1.25, 0.28);
  const btn = new THREE.Mesh(GEO_SPHERE, new THREE.MeshBasicMaterial({ color: '#4ADE80' }));
  btn.scale.setScalar(0.2);
  btn.position.set(0, 0.22, 0.18);
  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(0.95, 0.08, 8, 20),
    new THREE.MeshBasicMaterial({ color: '#FDE047' })
  );
  g.add(body, btn, halo);
  return g;
}

export function buildHiddenGate3D(revealed: boolean, opened: boolean): THREE.Group {
  const g = new THREE.Group();
  const frameMat = new THREE.MeshStandardMaterial({
    color: opened ? '#4ADE80' : revealed ? '#FACC15' : '#3F6212',
    emissive: opened ? '#16A34A' : revealed ? '#CA8A04' : '#1A2E05',
    emissiveIntensity: opened ? 0.6 : revealed ? 0.4 : 0.1,
    roughness: 0.4,
  });
  const arch = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.26, 10, 22, Math.PI), frameMat);
  g.add(arch);
  if (opened) {
    const portal = new THREE.Mesh(
      new THREE.CircleGeometry(1.85, 18, 0, Math.PI),
      new THREE.MeshBasicMaterial({ color: '#FDBA74', transparent: true, opacity: 0.72, side: THREE.DoubleSide })
    );
    g.add(portal);
  } else {
    const bars = new THREE.Mesh(
      GEO_BOX,
      new THREE.MeshStandardMaterial({ color: revealed ? '#334155' : '#166534', roughness: 0.6 })
    );
    bars.scale.set(3.2, 1.8, 0.25);
    bars.position.y = 0.9;
    g.add(bars);
  }
  return g;
}

export function buildDesertCactus3D(): THREE.Group {
  const g = new THREE.Group();
  const tex = getEarthTex();
  const mat = new THREE.MeshStandardMaterial({
    map: tex.foliage.map,
    bumpMap: tex.bark.bumpMap,
    bumpScale: 0.08,
    color: '#5F7F4D',
    roughness: 0.84,
  });
  const trunk = new THREE.Mesh(GEO_CYL, mat);
  trunk.scale.set(0.38, 2.8, 0.38);
  trunk.position.y = 1.4;
  trunk.castShadow = true;
  const armL = new THREE.Mesh(GEO_CYL, mat);
  armL.scale.set(0.24, 1.15, 0.24);
  armL.position.set(-0.68, 1.75, 0);
  armL.castShadow = true;
  const armR = new THREE.Mesh(GEO_CYL, mat);
  armR.scale.set(0.24, 0.95, 0.24);
  armR.position.set(0.68, 1.45, 0);
  armR.castShadow = true;
  g.add(trunk, armL, armR);
  return g;
}

/** Glowing 3D parchment clue paper displaying a secret safe code position & digit */
export function buildCluePaper3D(digit = 1, slotIndex = 0): THREE.Group {
  const g = new THREE.Group();
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 160;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#F5E6C4';
  ctx.fillRect(0, 0, 128, 160);
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 8;
  ctx.strokeRect(6, 6, 116, 148);
  ctx.fillStyle = '#78350F';
  ctx.font = 'bold 26px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(`#${slotIndex + 1}`, 64, 46);
  ctx.fillStyle = '#B91C1C';
  ctx.font = 'bold 80px system-ui, sans-serif';
  ctx.fillText(String(digit), 64, 126);

  const paperTex = new THREE.CanvasTexture(c);
  paperTex.colorSpace = THREE.SRGBColorSpace;
  const paperMat = new THREE.MeshStandardMaterial({
    map: paperTex,
    roughness: 0.72,
    emissive: '#F59E0B',
    emissiveIntensity: 0.28,
    side: THREE.DoubleSide,
  });
  const sheet = new THREE.Mesh(GEO_BOX, paperMat);
  sheet.scale.set(1.15, 1.45, 0.09);
  g.add(sheet);

  // Red wax seal & bright beacon halo so players spot papers high in the trees
  const seal = new THREE.Mesh(
    GEO_SPHERE,
    new THREE.MeshStandardMaterial({ color: '#B91C1C', roughness: 0.35 })
  );
  seal.scale.set(0.2, 0.2, 0.12);
  seal.position.set(0, -0.56, 0.09);
  g.add(seal);

  const halo = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.07, 8, 22),
    new THREE.MeshBasicMaterial({ color: '#FDE047', transparent: true, opacity: 0.78 })
  );
  g.add(halo);
  return g;
}

