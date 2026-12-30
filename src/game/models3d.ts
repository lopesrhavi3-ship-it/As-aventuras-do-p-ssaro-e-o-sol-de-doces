import * as THREE from 'three';
import {
  BIRD_SKINS,
  BirdSkin,
  CandyKind,
  FeaturedSolarBody,
  PlanetVariant,
  PlatformKind,
  SeaMonsterKind,
} from './types';

// Shared geometry pool to keep draw calls & allocations minimal
const GEO_SPHERE_LOW = new THREE.SphereGeometry(1, 14, 12);
const GEO_SPHERE_HIGH = new THREE.SphereGeometry(1, 22, 18);
const GEO_CONE = new THREE.ConeGeometry(1, 2, 10);
const GEO_CYL = new THREE.CylinderGeometry(1, 1, 1, 14);
const GEO_TORUS = new THREE.TorusGeometry(1, 0.34, 12, 24);
const GEO_RING_FLAT = new THREE.RingGeometry(1.28, 1.85, 32);

let cachedStarGeo: THREE.ExtrudeGeometry | null = null;
function getStarGeometry(): THREE.ExtrudeGeometry {
  if (cachedStarGeo) return cachedStarGeo;
  const shape = new THREE.Shape();
  const spikes = 5;
  const outerR = 1.05;
  const innerR = 0.46;
  for (let i = 0; i < spikes * 2; i += 1) {
    const r = i % 2 === 0 ? outerR : innerR;
    const ang = (i * Math.PI) / spikes - Math.PI / 2;
    const x = Math.cos(ang) * r;
    const y = Math.sin(ang) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  cachedStarGeo = new THREE.ExtrudeGeometry(shape, {
    depth: 0.34,
    bevelEnabled: true,
    bevelThickness: 0.14,
    bevelSize: 0.09,
    bevelSegments: 2,
  });
  cachedStarGeo.center();
  return cachedStarGeo;
}

export function getSkin(skinId: string): BirdSkin {
  return BIRD_SKINS.find((s) => s.id === skinId) ?? BIRD_SKINS[0];
}

export interface BirdRig3D {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  bodyMesh: THREE.Mesh;
  leftWing: THREE.Group;
  rightWing: THREE.Group;
  tailGroup: THREE.Group;
  shieldMesh: THREE.Mesh;
  speedRing: THREE.Mesh;
  gogglesGroup: THREE.Group;
  snorkelGroup: THREE.Group;
  outfitGroup: THREE.Group;
  leftEye: THREE.Group;
  rightEye: THREE.Group;
  skinId: string;
  outfitId: string;
  bodyMat: THREE.MeshStandardMaterial;
  wingMat: THREE.MeshStandardMaterial;
  crestMat: THREE.MeshStandardMaterial;
}

function buildOutfitGroup(outfitId: string): THREE.Group {
  const g = new THREE.Group();
  if (outfitId === 'scarf') {
    const mat = new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.65 });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.17, 10, 20), mat);
    collar.rotation.x = Math.PI / 2 + 0.12;
    collar.position.set(0, -0.34, 0.08);
    g.add(collar);
    const tail = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.72, 0.1), mat);
    tail.position.set(-0.56, -0.52, -0.36);
    tail.rotation.set(0.3, 0, 0.45);
    g.add(tail);
    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(0.34, 0.14, 0.12),
      new THREE.MeshStandardMaterial({ color: '#FDE047', roughness: 0.6 })
    );
    stripe.position.set(-0.62, -0.66, -0.38);
    stripe.rotation.set(0.3, 0, 0.45);
    g.add(stripe);
  } else if (outfitId === 'bowtie') {
    const mat = new THREE.MeshStandardMaterial({ color: '#8B5CF6', roughness: 0.42 });
    const left = new THREE.Mesh(GEO_CONE, mat);
    left.scale.set(0.22, 0.2, 0.16);
    left.rotation.z = -Math.PI / 2;
    left.position.set(-0.22, -0.38, 0.84);
    const right = left.clone();
    right.rotation.z = Math.PI / 2;
    right.position.x = 0.22;
    const knot = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.3, metalness: 0.4 })
    );
    knot.scale.setScalar(0.14);
    knot.position.set(0, -0.38, 0.88);
    g.add(left, right, knot);
  } else if (outfitId === 'cap') {
    const blue = new THREE.MeshStandardMaterial({ color: '#2563EB', roughness: 0.55 });
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.76, 18, 12, 0, Math.PI * 2, 0, Math.PI * 0.52), blue);
    dome.position.set(0, 0.44, -0.02);
    const brim = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.12, 0.72), new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.48 }));
    brim.position.set(0, 0.45, 0.66);
    brim.rotation.x = 0.14;
    const btn = new THREE.Mesh(GEO_SPHERE_LOW, new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.35 }));
    btn.scale.setScalar(0.13);
    btn.position.set(0, 1.18, -0.02);
    g.add(dome, brim, btn);
  } else if (outfitId === 'aviator') {
    const strap = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.08, 8, 22),
      new THREE.MeshStandardMaterial({ color: '#78350F', roughness: 0.7 })
    );
    strap.rotation.x = Math.PI / 2;
    strap.position.y = 0.36;
    g.add(strap);
    const rimMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.65, roughness: 0.25 });
    const lensMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', roughness: 0.1, metalness: 0.4, emissive: '#0284C7', emissiveIntensity: 0.25 });
    for (const sx of [-0.34, 0.34]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.07, 10, 18), rimMat);
      rim.position.set(sx, 0.36, 0.8);
      const lens = new THREE.Mesh(new THREE.CircleGeometry(0.24, 16), lensMat);
      lens.position.set(sx, 0.36, 0.82);
      g.add(rim, lens);
    }
  } else if (outfitId === 'sunhat') {
    const straw = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.75 });
    const brim = new THREE.Mesh(GEO_CYL, straw);
    brim.scale.set(1.32, 0.09, 1.32);
    brim.position.set(0, 0.64, -0.04);
    const top = new THREE.Mesh(GEO_CYL, straw);
    top.scale.set(0.7, 0.45, 0.7);
    top.position.set(0, 0.88, -0.04);
    const ribbon = new THREE.Mesh(GEO_CYL, new THREE.MeshStandardMaterial({ color: '#EF4444', roughness: 0.45 }));
    ribbon.scale.set(0.72, 0.14, 0.72);
    ribbon.position.set(0, 0.73, -0.04);
    g.add(brim, top, ribbon);
  } else if (outfitId === 'cape') {
    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(1.15, 1.25, 0.12),
      new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.55, emissive: '#991B1B', emissiveIntensity: 0.15 })
    );
    cape.position.set(0, -0.25, -0.86);
    cape.rotation.x = 0.42;
    g.add(cape);
  } else if (outfitId === 'tiara') {
    const band = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.06, 8, 22, Math.PI * 1.2),
      new THREE.MeshStandardMaterial({ color: '#E0F2FE', metalness: 0.8, roughness: 0.18 })
    );
    band.rotation.set(Math.PI / 2 - 0.5, 0, Math.PI * 0.9);
    band.position.set(0, 0.68, 0.18);
    const gem = new THREE.Mesh(
      getStarGeometry(),
      new THREE.MeshStandardMaterial({ color: '#38BDF8', emissive: '#38BDF8', emissiveIntensity: 0.8, roughness: 0.12, metalness: 0.3 })
    );
    gem.scale.setScalar(0.32);
    gem.position.set(0, 1.05, 0.46);
    g.add(band, gem);
  } else if (outfitId === 'crown') {
    const gold = new THREE.MeshStandardMaterial({ color: '#FACC15', metalness: 0.85, roughness: 0.18, emissive: '#B45309', emissiveIntensity: 0.2 });
    const base = new THREE.Mesh(GEO_CYL, gold);
    base.scale.set(0.56, 0.34, 0.56);
    base.position.set(0, 0.82, 0);
    g.add(base);
    for (let i = 0; i < 5; i += 1) {
      const a = (i * Math.PI * 2) / 5;
      const spike = new THREE.Mesh(GEO_CONE, gold);
      spike.scale.set(0.16, 0.26, 0.16);
      spike.position.set(Math.cos(a) * 0.46, 1.12, Math.sin(a) * 0.46);
      g.add(spike);
    }
    const ruby = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshStandardMaterial({ color: '#EF4444', emissive: '#DC2626', emissiveIntensity: 0.6, roughness: 0.15 })
    );
    ruby.scale.setScalar(0.12);
    ruby.position.set(0, 0.84, 0.56);
    g.add(ruby);
  } else if (outfitId === 'helmet') {
    const dome = new THREE.Mesh(
      GEO_SPHERE_HIGH,
      new THREE.MeshPhysicalMaterial({
        color: '#BAE6FD',
        transparent: true,
        opacity: 0.32,
        roughness: 0.08,
        metalness: 0.1,
        clearcoat: 1,
        depthWrite: false,
      })
    );
    dome.scale.setScalar(1.24);
    dome.position.y = 0.1;
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.86, 0.12, 10, 24),
      new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.78, roughness: 0.22 })
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.y = -0.62;
    g.add(dome, collar);
  }
  return g;
}

export function buildBird3D(skinId: string, outfitId: string): BirdRig3D {
  const skin = getSkin(skinId);
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const bodyMat = new THREE.MeshStandardMaterial({
    color: skin.body,
    roughness: 0.38,
    metalness: 0.04,
  });
  const bellyMat = new THREE.MeshStandardMaterial({
    color: skin.belly,
    roughness: 0.58,
  });
  const wingMat = new THREE.MeshStandardMaterial({
    color: skin.wing,
    roughness: 0.44,
    metalness: 0.05,
  });
  const crestMat = new THREE.MeshStandardMaterial({
    color: skin.crest,
    roughness: 0.42,
  });
  const beakMat = new THREE.MeshStandardMaterial({
    color: skin.beak,
    roughness: 0.3,
    metalness: 0.12,
  });
  const cheekMat = new THREE.MeshStandardMaterial({
    color: skin.cheek,
    roughness: 0.6,
  });

  // Plump stylized hero body
  const bodyMesh = new THREE.Mesh(GEO_SPHERE_HIGH, bodyMat);
  bodyMesh.scale.set(0.95, 0.9, 0.92);
  bodyMesh.castShadow = true;
  bodyGroup.add(bodyMesh);

  // Soft belly patch
  const belly = new THREE.Mesh(GEO_SPHERE_LOW, bellyMat);
  belly.scale.set(0.68, 0.62, 0.36);
  belly.position.set(0, -0.22, 0.65);
  bodyGroup.add(belly);

  // Cute crest feathers on top
  for (let i = 0; i < 3; i += 1) {
    const feather = new THREE.Mesh(GEO_SPHERE_LOW, crestMat);
    feather.scale.set(0.18, 0.36, 0.18);
    feather.position.set((i - 1) * 0.22, 0.92 - Math.abs(i - 1) * 0.08, 0.05 - i * 0.04);
    feather.rotation.z = (1 - i) * 0.38;
    bodyGroup.add(feather);
  }

  // Expressive eyes
  const makeEye = (side: -1 | 1) => {
    const eg = new THREE.Group();
    eg.position.set(side * 0.32, 0.22, 0.74);
    const white = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshPhysicalMaterial({ color: '#FFFFFF', roughness: 0.08, clearcoat: 1.0, clearcoatRoughness: 0.05 })
    );
    white.scale.set(0.24, 0.27, 0.16);
    const pupil = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshPhysicalMaterial({ color: '#0F172A', roughness: 0.05, clearcoat: 1.0, clearcoatRoughness: 0.04 })
    );
    pupil.scale.set(0.12, 0.15, 0.09);
    pupil.position.set(side * 0.02, -0.02, 0.12);
    const glint = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshBasicMaterial({ color: '#FFFFFF' })
    );
    glint.scale.setScalar(0.05);
    glint.position.set(side * 0.06, 0.07, 0.18);
    eg.add(white, pupil, glint);
    return eg;
  };
  const leftEye = makeEye(-1);
  const rightEye = makeEye(1);
  bodyGroup.add(leftEye, rightEye);

  // Rosy cheeks
  for (const side of [-1, 1] as const) {
    const cheek = new THREE.Mesh(GEO_SPHERE_LOW, cheekMat);
    cheek.scale.set(0.18, 0.11, 0.08);
    cheek.position.set(side * 0.54, -0.02, 0.68);
    bodyGroup.add(cheek);
  }

  // Rounded golden beak
  const beak = new THREE.Mesh(GEO_CONE, beakMat);
  beak.scale.set(0.28, 0.32, 0.26);
  beak.rotation.x = Math.PI * 0.56;
  beak.position.set(0, 0.02, 1.02);
  bodyGroup.add(beak);

  // Articulated flapping wings
  const makeWing = (side: -1 | 1) => {
    const wg = new THREE.Group();
    wg.position.set(side * 0.86, 0.04, -0.06);
    const wingMain = new THREE.Mesh(GEO_SPHERE_LOW, wingMat);
    wingMain.scale.set(0.56, 0.28, 0.44);
    wingMain.position.set(side * 0.34, 0, 0);
    wingMain.castShadow = true;
    const tip = new THREE.Mesh(GEO_SPHERE_LOW, wingMat);
    tip.scale.set(0.32, 0.2, 0.28);
    tip.position.set(side * 0.72, -0.04, -0.04);
    wg.add(wingMain, tip);
    return wg;
  };
  const leftWing = makeWing(-1);
  const rightWing = makeWing(1);
  bodyGroup.add(leftWing, rightWing);

  // Tail feathers
  const tailGroup = new THREE.Group();
  tailGroup.position.set(0, -0.14, -0.82);
  for (let i = -1; i <= 1; i += 1) {
    const tf = new THREE.Mesh(GEO_SPHERE_LOW, wingMat);
    tf.scale.set(0.22, 0.14, 0.44);
    tf.position.set(i * 0.22, Math.abs(i) * 0.04, -0.2);
    tf.rotation.set(0.28, i * 0.28, 0);
    tailGroup.add(tf);
  }
  bodyGroup.add(tailGroup);

  // Little orange feet
  for (const side of [-1, 1] as const) {
    const foot = new THREE.Mesh(GEO_SPHERE_LOW, beakMat);
    foot.scale.set(0.22, 0.11, 0.3);
    foot.position.set(side * 0.34, -0.86, 0.16);
    bodyGroup.add(foot);
  }

  // Outfit attachment
  const outfitGroup = buildOutfitGroup(outfitId);
  bodyGroup.add(outfitGroup);

  // === Animated Diving Goggles (Óculos de Mergulho!) ===
  const gogglesGroup = new THREE.Group();
  gogglesGroup.visible = false;
  const gFrameMat = new THREE.MeshStandardMaterial({
    color: '#06B6D4',
    roughness: 0.25,
    metalness: 0.2,
    emissive: '#0891B2',
    emissiveIntensity: 0.25,
  });
  const gStrapMat = new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.55 });
  const gLensMat = new THREE.MeshPhysicalMaterial({
    color: '#E0F2FE',
    transparent: true,
    opacity: 0.46,
    roughness: 0.05,
    clearcoat: 1,
    depthWrite: false,
  });
  const strap = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.085, 8, 28), gStrapMat);
  strap.rotation.x = Math.PI / 2;
  strap.position.set(0, 0.22, -0.02);
  gogglesGroup.add(strap);
  // Mask rim (single wide scuba mask across both eyes!)
  const maskBox = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.62, 0.34), gFrameMat);
  maskBox.position.set(0, 0.22, 0.82);
  const maskInner = new THREE.Mesh(new THREE.BoxGeometry(0.98, 0.44, 0.38), gLensMat);
  maskInner.position.set(0, 0.22, 0.84);
  const nosePocket = new THREE.Mesh(GEO_SPHERE_LOW, gFrameMat);
  nosePocket.scale.set(0.22, 0.16, 0.16);
  nosePocket.position.set(0, -0.02, 0.94);
  gogglesGroup.add(maskBox, maskInner, nosePocket);
  bodyGroup.add(gogglesGroup);

  // === Animated Diving Snorkel (Respirador de Mergulho!) ===
  const snorkelGroup = new THREE.Group();
  snorkelGroup.visible = false;
  const snkCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, -0.08, 1.02),
    new THREE.Vector3(0.58, -0.1, 0.88),
    new THREE.Vector3(0.98, 0.08, 0.36),
    new THREE.Vector3(1.06, 0.88, 0.18),
    new THREE.Vector3(1.04, 1.56, 0.14),
  ]);
  const snkTube = new THREE.Mesh(
    new THREE.TubeGeometry(snkCurve, 22, 0.11, 10, false),
    new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.32, metalness: 0.15 })
  );
  const snkMouth = new THREE.Mesh(
    new THREE.BoxGeometry(0.32, 0.18, 0.22),
    new THREE.MeshStandardMaterial({ color: '#06B6D4', roughness: 0.4 })
  );
  snkMouth.position.set(0.06, -0.08, 1.02);
  const snkTip = new THREE.Mesh(
    GEO_CYL,
    new THREE.MeshStandardMaterial({ color: '#FF4D6D', emissive: '#E11D48', emissiveIntensity: 0.35, roughness: 0.3 })
  );
  snkTip.scale.set(0.145, 0.34, 0.145);
  snkTip.position.set(1.04, 1.58, 0.14);
  snorkelGroup.add(snkTube, snkMouth, snkTip);
  bodyGroup.add(snorkelGroup);

  // Shield bubble aura
  const shieldMesh = new THREE.Mesh(
    GEO_SPHERE_HIGH,
    new THREE.MeshPhysicalMaterial({
      color: '#38BDF8',
      transparent: true,
      opacity: 0.28,
      roughness: 0.08,
      emissive: '#38BDF8',
      emissiveIntensity: 0.45,
      depthWrite: false,
    })
  );
  shieldMesh.scale.setScalar(1.48);
  shieldMesh.visible = false;
  root.add(shieldMesh);

  // Speed turbo ring
  const speedRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.38, 0.1, 8, 28),
    new THREE.MeshBasicMaterial({ color: '#FDE047', transparent: true, opacity: 0.85 })
  );
  speedRing.visible = false;
  root.add(speedRing);

  return {
    root,
    bodyGroup,
    bodyMesh,
    leftWing,
    rightWing,
    tailGroup,
    shieldMesh,
    speedRing,
    gogglesGroup,
    snorkelGroup,
    outfitGroup,
    leftEye,
    rightEye,
    skinId,
    outfitId,
    bodyMat,
    wingMat,
    crestMat,
  };
}

export function applyBirdSkinAndOutfit(rig: BirdRig3D, skinId: string, outfitId: string): void {
  if (rig.skinId !== skinId) {
    rig.skinId = skinId;
    const skin = getSkin(skinId);
    rig.bodyMat.color.set(skin.body);
    rig.wingMat.color.set(skin.wing);
    rig.crestMat.color.set(skin.crest);
  }
  if (rig.outfitId !== outfitId) {
    rig.outfitId = outfitId;
    rig.bodyGroup.remove(rig.outfitGroup);
    rig.outfitGroup = buildOutfitGroup(outfitId);
    rig.bodyGroup.add(rig.outfitGroup);
  }
}

export function buildPlatform3D(kind: PlatformKind, planetVariant: PlanetVariant, widthUnits: number, hasSpring: boolean): THREE.Group {
  const g = new THREE.Group();
  const halfW = widthUnits * 0.5;

  if (kind === 'planet') {
    const palettes: Record<PlanetVariant, { main: string; band: string; ring?: string }> = {
      earth: { main: '#2563EB', band: '#22C55E' },
      mars: { main: '#EF4444', band: '#B91C1C' },
      saturn: { main: '#F59E0B', band: '#FDE68A', ring: '#FCD34D' },
      jupiter: { main: '#F97316', band: '#FDE68A' },
      neptune: { main: '#3B82F6', band: '#60A5FA' },
      venus: { main: '#FBBF24', band: '#F59E0B' },
      moon: { main: '#CBD5E1', band: '#94A3B8' },
      nebula: { main: '#A855F7', band: '#F472B6', ring: '#38BDF8' },
    };
    const pal = palettes[planetVariant];
    const core = new THREE.Mesh(
      GEO_SPHERE_HIGH,
      new THREE.MeshStandardMaterial({ color: pal.main, roughness: 0.42, metalness: 0.08 })
    );
    core.scale.set(halfW * 0.92, 0.58, 0.78);
    core.receiveShadow = true;
    g.add(core);

    const band = new THREE.Mesh(
      new THREE.TorusGeometry(halfW * 0.72, 0.12, 8, 22),
      new THREE.MeshStandardMaterial({ color: pal.band, roughness: 0.55 })
    );
    band.rotation.x = Math.PI / 2 - 0.18;
    band.scale.set(1.12, 0.76, 1);
    g.add(band);

    if (pal.ring) {
      const ring = new THREE.Mesh(
        new THREE.RingGeometry(halfW * 0.95, halfW * 1.28, 28),
        new THREE.MeshStandardMaterial({ color: pal.ring, side: THREE.DoubleSide, transparent: true, opacity: 0.78, roughness: 0.4 })
      );
      ring.rotation.x = Math.PI / 2 - 0.3;
      g.add(ring);
    }
  } else {
    // Fluffy multi-puff vibrant cloud!
    const color =
      kind === 'fragile' ? '#FEF08A' : kind === 'moving' ? '#BAE6FD' : kind === 'spring' ? '#D1FAE5' : '#FFFFFF';
    const mat = new THREE.MeshStandardMaterial({
      color,
      roughness: 0.85,
      metalness: 0,
      emissive: kind === 'moving' ? '#38BDF8' : kind === 'spring' ? '#34D399' : '#E0F2FE',
      emissiveIntensity: kind === 'cloud' ? 0.08 : 0.18,
    });
    const puffCount = 5;
    for (let i = 0; i < puffCount; i += 1) {
      const t = i / (puffCount - 1) - 0.5; // -0.5..0.5
      const puff = new THREE.Mesh(GEO_SPHERE_LOW, mat);
      const r = 0.54 + (1 - Math.abs(t) * 1.6) * 0.28;
      puff.scale.set(r * 1.18, r * 0.72, r * 0.92);
      puff.position.set(t * widthUnits * 0.72, (1 - Math.abs(t) * 2) * 0.12 - 0.08, (i % 2 === 0 ? 1 : -1) * 0.12);
      puff.receiveShadow = true;
      g.add(puff);
    }
  }

  if (hasSpring || kind === 'spring') {
    const springMat = new THREE.MeshStandardMaterial({ color: '#10B981', metalness: 0.35, roughness: 0.28, emissive: '#059669', emissiveIntensity: 0.25 });
    const coil = new THREE.Mesh(GEO_TORUS, springMat);
    coil.scale.set(0.46, 0.46, 0.38);
    coil.rotation.x = Math.PI / 2;
    coil.position.y = 0.46;
    const cap = new THREE.Mesh(GEO_CYL, new THREE.MeshStandardMaterial({ color: '#FACC15', roughness: 0.26, metalness: 0.3 }));
    cap.scale.set(0.54, 0.16, 0.54);
    cap.position.y = 0.62;
    g.add(coil, cap);
  }

  return g;
}

export function buildCandy3D(kind: CandyKind, rainbow: boolean): THREE.Group {
  const g = new THREE.Group();
  const baseColor = rainbow
    ? '#FF4D6D'
    : kind === 'donut'
      ? '#F472B6'
      : kind === 'lollipop'
        ? '#38BDF8'
        : kind === 'gumdrop'
          ? '#34D399'
          : '#A855F7';

  const mainMat = new THREE.MeshStandardMaterial({
    color: baseColor,
    roughness: 0.22,
    metalness: 0.12,
    emissive: baseColor,
    emissiveIntensity: rainbow ? 0.55 : 0.22,
  });

  if (kind === 'donut') {
    const dough = new THREE.Mesh(
      new THREE.TorusGeometry(0.52, 0.22, 12, 22),
      new THREE.MeshStandardMaterial({ color: '#F59E0B', roughness: 0.55 })
    );
    const glaze = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.2, 12, 22, Math.PI * 2), mainMat);
    glaze.position.z = 0.08;
    g.add(dough, glaze);
    const spColors = ['#FDE047', '#38BDF8', '#FFFFFF', '#4ADE80'];
    for (let i = 0; i < 6; i += 1) {
      const a = (i * Math.PI * 2) / 6;
      const sp = new THREE.Mesh(
        new THREE.BoxGeometry(0.14, 0.06, 0.06),
        new THREE.MeshBasicMaterial({ color: spColors[i % spColors.length] })
      );
      sp.position.set(Math.cos(a) * 0.52, Math.sin(a) * 0.52, 0.28);
      sp.rotation.z = a + 0.5;
      g.add(sp);
    }
  } else if (kind === 'lollipop') {
    const stick = new THREE.Mesh(
      GEO_CYL,
      new THREE.MeshStandardMaterial({ color: '#FFFFFF', roughness: 0.45 })
    );
    stick.scale.set(0.08, 0.95, 0.08);
    stick.position.y = -0.36;
    const head = new THREE.Mesh(GEO_SPHERE_LOW, mainMat);
    head.scale.set(0.52, 0.52, 0.26);
    head.position.y = 0.34;
    const swirl = new THREE.Mesh(
      new THREE.TorusGeometry(0.28, 0.07, 8, 18),
      new THREE.MeshBasicMaterial({ color: '#FEF08A' })
    );
    swirl.position.set(0, 0.34, 0.22);
    g.add(stick, head, swirl);
  } else if (kind === 'gumdrop') {
    const drop = new THREE.Mesh(GEO_SPHERE_HIGH, mainMat);
    drop.scale.set(0.54, 0.62, 0.54);
    const sugar = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshBasicMaterial({ color: '#FFFFFF', transparent: true, opacity: 0.35 })
    );
    sugar.scale.set(0.32, 0.22, 0.22);
    sugar.position.set(-0.18, 0.22, 0.34);
    g.add(drop, sugar);
  } else {
    // Fun gummy worm!
    const segColors = ['#A855F7', '#F472B6', '#FACC15', '#34D399'];
    for (let i = 0; i < 4; i += 1) {
      const seg = new THREE.Mesh(
        GEO_SPHERE_LOW,
        rainbow
          ? mainMat
          : new THREE.MeshStandardMaterial({ color: segColors[i], roughness: 0.25, emissive: segColors[i], emissiveIntensity: 0.2 })
      );
      seg.scale.setScalar(0.26);
      seg.position.set((i - 1.5) * 0.32, Math.sin(i * 1.4) * 0.24, 0);
      g.add(seg);
    }
  }

  if (rainbow) {
    const halo = new THREE.Mesh(
      new THREE.TorusGeometry(0.84, 0.07, 8, 22),
      new THREE.MeshBasicMaterial({ color: '#FDE047', transparent: true, opacity: 0.85 })
    );
    halo.name = 'rainbowHalo';
    g.add(halo);
  }

  return g;
}

export function buildCoin3D(): THREE.Group {
  const g = new THREE.Group();
  const goldMat = new THREE.MeshPhysicalMaterial({
    color: '#FACC15',
    metalness: 0.94,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    emissive: '#B45309',
    emissiveIntensity: 0.18,
  });
  const coin = new THREE.Mesh(GEO_CYL, goldMat);
  coin.scale.set(0.46, 0.14, 0.46);
  coin.rotation.x = Math.PI / 2;
  const inner = new THREE.Mesh(
    new THREE.TorusGeometry(0.32, 0.045, 8, 18),
    new THREE.MeshPhysicalMaterial({ color: '#FEF08A', metalness: 0.96, roughness: 0.08, clearcoat: 1.0 })
  );
  g.add(coin, inner);
  return g;
}

export function buildStar3D(): THREE.Group {
  const g = new THREE.Group();
  const starMat = new THREE.MeshPhysicalMaterial({
    color: '#FDE047',
    metalness: 0.92,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.05,
    emissive: '#D97706',
    emissiveIntensity: 0.45,
  });
  const mesh = new THREE.Mesh(getStarGeometry(), starMat);
  mesh.scale.setScalar(0.85);
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(1.05, 0.06, 8, 24),
    new THREE.MeshBasicMaterial({ color: '#FEF9C3', transparent: true, opacity: 0.75 })
  );
  ring.name = 'starRing';
  g.add(mesh, ring);
  return g;
}

export function buildHazard3D(kind: 'stormCloud' | 'grumpyBird' | 'meteor'): THREE.Group {
  const g = new THREE.Group();
  if (kind === 'stormCloud') {
    const dark = new THREE.MeshStandardMaterial({ color: '#334155', roughness: 0.8 });
    for (let i = -1; i <= 1; i += 1) {
      const p = new THREE.Mesh(GEO_SPHERE_LOW, dark);
      p.scale.set(0.48, 0.38, 0.45);
      p.position.set(i * 0.38, Math.abs(i) === 0 ? 0.1 : -0.04, 0);
      g.add(p);
    }
    const bolt = new THREE.Mesh(
      GEO_CONE,
      new THREE.MeshBasicMaterial({ color: '#FACC15' })
    );
    bolt.scale.set(0.18, 0.42, 0.14);
    bolt.rotation.z = Math.PI;
    bolt.position.set(0, -0.45, 0.25);
    g.add(bolt);
  } else if (kind === 'grumpyBird') {
    const body = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshStandardMaterial({ color: '#7E22CE', roughness: 0.42 })
    );
    body.scale.set(0.62, 0.56, 0.56);
    const beak = new THREE.Mesh(
      GEO_CONE,
      new THREE.MeshStandardMaterial({ color: '#F97316', roughness: 0.35 })
    );
    beak.scale.set(0.2, 0.24, 0.2);
    beak.rotation.x = Math.PI * 0.5;
    beak.position.set(0, -0.06, 0.56);
    const brow = new THREE.Mesh(
      new THREE.BoxGeometry(0.66, 0.12, 0.16),
      new THREE.MeshBasicMaterial({ color: '#0F172A' })
    );
    brow.position.set(0, 0.26, 0.48);
    g.add(body, beak, brow);
  } else {
    const rock = new THREE.Mesh(
      new THREE.DodecahedronGeometry(0.68, 0),
      new THREE.MeshStandardMaterial({ color: '#7C2D12', roughness: 0.85, emissive: '#EA580C', emissiveIntensity: 0.38 })
    );
    const glow = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshBasicMaterial({ color: '#F97316', transparent: true, opacity: 0.45 })
    );
    glow.scale.setScalar(0.92);
    g.add(rock, glow);
  }
  return g;
}

export interface SeaMonsterRig3D {
  root: THREE.Group;
  bodyMat: THREE.MeshStandardMaterial;
  tentacles: THREE.Object3D[];
  jaw: THREE.Object3D | null;
  lure: THREE.Object3D | null;
  hpBarFill: THREE.Mesh;
  hpBarGroup: THREE.Group;
}

/**
 * Hilarious, super-ugly 3D cartoon sea monsters ("monstros marinhos feios demais")!
 */
export function buildSeaMonster3D(kind: SeaMonsterKind): SeaMonsterRig3D {
  const root = new THREE.Group();
  const tentacles: THREE.Object3D[] = [];
  let jaw: THREE.Object3D | null = null;
  let lure: THREE.Object3D | null = null;

  const skinColors: Record<SeaMonsterKind, string> = {
    angler: '#4D7C0F', // slimy swamp green
    octoblob: '#7E22CE', // toxic warty purple
    puffer: '#D97706', // bloated bumpy mud-orange
    eel: '#0F766E', // radioactive dark teal
  };
  const wartColors: Record<SeaMonsterKind, string> = {
    angler: '#A3E635',
    octoblob: '#4ADE80',
    puffer: '#A855F7',
    eel: '#F43F5E',
  };

  const bodyMat = new THREE.MeshStandardMaterial({
    color: skinColors[kind],
    roughness: 0.48,
    metalness: 0.06,
    emissive: skinColors[kind],
    emissiveIntensity: 0.16,
  });
  const wartMat = new THREE.MeshStandardMaterial({ color: wartColors[kind], roughness: 0.35 });
  const toothMat = new THREE.MeshStandardMaterial({ color: '#FEF08A', roughness: 0.3 });
  const mouthInsideMat = new THREE.MeshBasicMaterial({ color: '#450A0A' });
  const eyeWhiteMat = new THREE.MeshStandardMaterial({ color: '#FEF9C3', roughness: 0.18 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: '#DC2626' });

  const makeGooglyEye = (x: number, y: number, z: number, scale: number, stalk = false) => {
    const eg = new THREE.Group();
    if (stalk) {
      const s = new THREE.Mesh(GEO_CYL, bodyMat);
      s.scale.set(0.11 * scale, 0.55 * scale, 0.11 * scale);
      s.position.set(x * 0.85, y - 0.18, z * 0.9);
      s.rotation.z = x > 0 ? -0.35 : 0.35;
      root.add(s);
    }
    eg.position.set(x, y, z);
    const w = new THREE.Mesh(GEO_SPHERE_LOW, eyeWhiteMat);
    w.scale.setScalar(scale);
    const p = new THREE.Mesh(GEO_SPHERE_LOW, pupilMat);
    p.scale.setScalar(scale * 0.48);
    p.position.set((Math.random() - 0.5) * scale * 0.4, (Math.random() - 0.5) * scale * 0.35, scale * 0.72);
    // Ugly bushy unibrow
    const brow = new THREE.Mesh(new THREE.BoxGeometry(scale * 2.1, scale * 0.42, scale * 0.4), new THREE.MeshStandardMaterial({ color: '#1C1917', roughness: 0.9 }));
    brow.position.set(0, scale * 0.95, scale * 0.45);
    brow.rotation.z = x > 0 ? 0.35 : -0.35;
    eg.add(w, p, brow);
    return eg;
  };

  if (kind === 'angler') {
    const torso = new THREE.Mesh(GEO_SPHERE_HIGH, bodyMat);
    torso.scale.set(1.22, 1.05, 1.15);
    root.add(torso);

    // Huge gaping ugly mouth & crooked underbite jaw
    const mouthHole = new THREE.Mesh(GEO_SPHERE_LOW, mouthInsideMat);
    mouthHole.scale.set(0.86, 0.55, 0.45);
    mouthHole.position.set(0, -0.25, 0.84);
    root.add(mouthHole);

    const jawGroup = new THREE.Group();
    jawGroup.position.set(0, -0.58, 0.72);
    const lowerLip = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.36, 0.65), wartMat);
    jawGroup.add(lowerLip);
    for (let i = -3; i <= 3; i += 1) {
      const fang = new THREE.Mesh(GEO_CONE, toothMat);
      fang.scale.set(0.11, 0.28 + (Math.abs(i) % 2) * 0.14, 0.11);
      fang.position.set(i * 0.2, 0.28, 0.22);
      fang.rotation.z = (i % 2 === 0 ? 1 : -1) * 0.16;
      jawGroup.add(fang);
    }
    root.add(jawGroup);
    jaw = jawGroup;

    // Upper crooked fangs
    for (let i = -2; i <= 2; i += 1) {
      const fang = new THREE.Mesh(GEO_CONE, toothMat);
      fang.scale.set(0.12, 0.32, 0.12);
      fang.rotation.z = Math.PI + (i % 2 === 0 ? 0.2 : -0.15);
      fang.position.set(i * 0.24, 0.08, 1.05);
      root.add(fang);
    }

    // Mismatched bulging googly eyes
    root.add(makeGooglyEye(-0.48, 0.52, 0.84, 0.36));
    root.add(makeGooglyEye(0.52, 0.64, 0.78, 0.24));

    // Glowing ugly lure antenna
    const antGroup = new THREE.Group();
    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, 0.9, 0),
      new THREE.Vector3(0, 1.65, 0.45),
      new THREE.Vector3(0, 1.38, 1.18),
    ]);
    const stem = new THREE.Mesh(new THREE.TubeGeometry(curve, 12, 0.07, 8, false), bodyMat);
    const bulb = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshBasicMaterial({ color: '#FF4D6D' })
    );
    bulb.scale.setScalar(0.28);
    bulb.position.set(0, 1.35, 1.24);
    antGroup.add(stem, bulb);
    root.add(antGroup);
    lure = antGroup;

    // Warts & floppy side fins
    for (let i = 0; i < 6; i += 1) {
      const wart = new THREE.Mesh(GEO_SPHERE_LOW, wartMat);
      wart.scale.setScalar(0.16 + (i % 2) * 0.08);
      wart.position.set((i - 2.5) * 0.38, 0.2 + Math.sin(i * 2) * 0.45, -0.4 + (i % 3) * 0.35);
      root.add(wart);
    }
    for (const s of [-1, 1] as const) {
      const fin = new THREE.Mesh(GEO_CONE, wartMat);
      fin.scale.set(0.32, 0.65, 0.14);
      fin.rotation.z = s * -1.4;
      fin.position.set(s * 1.32, -0.1, 0);
      root.add(fin);
      tentacles.push(fin);
    }
  } else if (kind === 'octoblob') {
    const head = new THREE.Mesh(GEO_SPHERE_HIGH, bodyMat);
    head.scale.set(1.18, 1.24, 1.08);
    head.position.y = 0.25;
    root.add(head);

    // Googly eyes on stalks!
    root.add(makeGooglyEye(-0.55, 1.05, 0.72, 0.32, true));
    root.add(makeGooglyEye(0.55, 1.2, 0.68, 0.26, true));

    // Buck-toothed goofy grin + gross pink tongue
    const mouth = new THREE.Mesh(new THREE.BoxGeometry(1.05, 0.36, 0.25), mouthInsideMat);
    mouth.position.set(0, -0.05, 1.02);
    const tooth1 = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.28, 0.14), toothMat);
    tooth1.position.set(-0.18, 0.02, 1.12);
    const tooth2 = tooth1.clone();
    tooth2.position.set(0.18, -0.02, 1.12);
    const tongue = new THREE.Mesh(
      GEO_SPHERE_LOW,
      new THREE.MeshStandardMaterial({ color: '#FB7185', roughness: 0.25 })
    );
    tongue.scale.set(0.26, 0.16, 0.4);
    tongue.position.set(0.1, -0.24, 1.16);
    root.add(mouth, tooth1, tooth2, tongue);
    jaw = tongue;

    // 6 waving crooked tentacles
    for (let i = 0; i < 6; i += 1) {
      const a = (i / 6) * Math.PI * 2;
      const tg = new THREE.Group();
      tg.position.set(Math.cos(a) * 0.72, -0.58, Math.sin(a) * 0.56);
      const limb = new THREE.Mesh(GEO_CONE, i % 2 === 0 ? bodyMat : wartMat);
      limb.scale.set(0.26, 0.92, 0.24);
      limb.rotation.z = Math.PI + Math.cos(a) * 0.4;
      limb.position.y = -0.55;
      tg.add(limb);
      root.add(tg);
      tentacles.push(tg);
    }

    // Green slimy warts
    for (let i = 0; i < 7; i += 1) {
      const wart = new THREE.Mesh(GEO_SPHERE_LOW, wartMat);
      wart.scale.setScalar(0.14 + (i % 3) * 0.07);
      wart.position.set(Math.sin(i * 1.9) * 0.95, 0.5 + Math.cos(i * 2.4) * 0.55, 0.5);
      root.add(wart);
    }
  } else if (kind === 'puffer') {
    const ball = new THREE.Mesh(GEO_SPHERE_HIGH, bodyMat);
    ball.scale.setScalar(1.22);
    root.add(ball);

    // Ugly spikes all over!
    for (let i = 0; i < 14; i += 1) {
      const phi = Math.acos(1 - (2 * (i + 0.5)) / 14);
      const theta = Math.PI * (1 + Math.sqrt(5)) * i;
      const spike = new THREE.Mesh(GEO_CONE, wartMat);
      spike.scale.set(0.18, 0.42, 0.18);
      spike.position.set(
        Math.sin(phi) * Math.cos(theta) * 1.18,
        Math.cos(phi) * 1.18,
        Math.sin(phi) * Math.sin(theta) * 1.18
      );
      spike.lookAt(spike.position.clone().multiplyScalar(2));
      spike.rotateX(Math.PI / 2);
      root.add(spike);
    }

    root.add(makeGooglyEye(-0.46, 0.34, 0.98, 0.34));
    root.add(makeGooglyEye(0.42, 0.22, 1.0, 0.28));

    // Puffy lips & protruding fang
    const lips = new THREE.Mesh(
      new THREE.TorusGeometry(0.32, 0.12, 8, 16),
      new THREE.MeshStandardMaterial({ color: '#F43F5E', roughness: 0.32 })
    );
    lips.position.set(0, -0.32, 1.14);
    const tooth = new THREE.Mesh(GEO_CONE, toothMat);
    tooth.scale.set(0.12, 0.28, 0.1);
    tooth.position.set(-0.14, -0.22, 1.24);
    root.add(lips, tooth);
    jaw = lips;
  } else {
    // Slithering radioactive eel!
    for (let i = 0; i < 4; i += 1) {
      const seg = new THREE.Mesh(GEO_SPHERE_HIGH, i % 2 === 0 ? bodyMat : wartMat);
      const r = 0.85 - i * 0.12;
      seg.scale.set(r * 1.1, r * 0.95, r);
      seg.position.set((i - 1.2) * 0.65, Math.sin(i * 1.6) * 0.28, -i * 0.18);
      root.add(seg);
      tentacles.push(seg);
    }
    const fin = new THREE.Mesh(
      new THREE.BoxGeometry(1.9, 0.45, 0.12),
      wartMat
    );
    fin.position.set(-0.1, 0.88, -0.1);
    root.add(fin);
    root.add(makeGooglyEye(-0.62, 0.42, 0.68, 0.35));
    root.add(makeGooglyEye(-0.12, 0.52, 0.72, 0.26));
    const jawM = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.34, 0.45), mouthInsideMat);
    jawM.position.set(-0.45, -0.28, 0.68);
    root.add(jawM);
    jaw = jawM;
    for (let i = 0; i < 3; i += 1) {
      const f = new THREE.Mesh(GEO_CONE, toothMat);
      f.scale.set(0.09, 0.26, 0.09);
      f.position.set(-0.72 + i * 0.26, -0.18, 0.86);
      root.add(f);
    }
  }

  // Floating mini HP bar above monster
  const hpBarGroup = new THREE.Group();
  hpBarGroup.position.set(0, 1.92, 0);
  const bg = new THREE.Mesh(
    new THREE.PlaneGeometry(1.75, 0.22),
    new THREE.MeshBasicMaterial({ color: '#0F172A', side: THREE.DoubleSide })
  );
  const fill = new THREE.Mesh(
    new THREE.PlaneGeometry(1.62, 0.14),
    new THREE.MeshBasicMaterial({ color: '#4ADE80', side: THREE.DoubleSide })
  );
  fill.position.z = 0.02;
  hpBarGroup.add(bg, fill);
  root.add(hpBarGroup);

  return { root, bodyMat, tentacles, jaw, lure, hpBarFill: fill, hpBarGroup };
}

export function buildSolarBody3D(body: FeaturedSolarBody): THREE.Group {
  const g = new THREE.Group();
  if (body === 'none') return g;

  const presets: Record<Exclude<FeaturedSolarBody, 'none'>, { r: number; color: string; emissive: string; ring?: string; eInt?: number }> = {
    sun: { r: 7.2, color: '#FACC15', emissive: '#F97316', eInt: 0.95 },
    mercury: { r: 3.4, color: '#94A3B8', emissive: '#475569', eInt: 0.12 },
    venus: { r: 4.5, color: '#F59E0B', emissive: '#B45309', eInt: 0.2 },
    earth: { r: 4.8, color: '#2563EB', emissive: '#0284C7', eInt: 0.28 },
    mars: { r: 4.0, color: '#DC2626', emissive: '#991B1B', eInt: 0.22 },
    jupiter: { r: 6.4, color: '#EA580C', emissive: '#C2410C', eInt: 0.2 },
    saturn: { r: 5.5, color: '#FBBF24', emissive: '#B45309', ring: '#FDE68A', eInt: 0.22 },
    uranus: { r: 4.6, color: '#38BDF8', emissive: '#0284C7', ring: '#BAE6FD', eInt: 0.24 },
    neptune: { r: 4.8, color: '#1D4ED8', emissive: '#1E40AF', eInt: 0.26 },
    pluto: { r: 2.9, color: '#CBD5E1', emissive: '#64748B', eInt: 0.16 },
    galaxy: { r: 6.2, color: '#A855F7', emissive: '#EC4899', ring: '#38BDF8', eInt: 0.72 },
  };
  const cfg = presets[body];
  const sphere = new THREE.Mesh(
    GEO_SPHERE_HIGH,
    new THREE.MeshStandardMaterial({
      color: cfg.color,
      emissive: cfg.emissive,
      emissiveIntensity: cfg.eInt ?? 0.22,
      roughness: 0.52,
    })
  );
  sphere.scale.setScalar(cfg.r);
  g.add(sphere);

  if (cfg.ring) {
    const ring = new THREE.Mesh(
      GEO_RING_FLAT,
      new THREE.MeshBasicMaterial({ color: cfg.ring, side: THREE.DoubleSide, transparent: true, opacity: 0.65 })
    );
    ring.scale.setScalar(cfg.r * 0.95);
    ring.rotation.x = Math.PI * 0.42;
    ring.rotation.y = 0.28;
    g.add(ring);
  }

  return g;
}
