import * as THREE from 'three';

function finalizeColorTex(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  return tex;
}

/** Realistic shimmering ocean water texture with wave crests and specular foam streaks */
export function createOceanWaterTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#0E7490');
  g.addColorStop(0.5, '#0891B2');
  g.addColorStop(1, '#0284C7');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Soft overlapping swell bands
  for (let i = 0; i < 64; i += 1) {
    const x = (i * 89) % 512;
    const y = (i * 67) % 512;
    const w = 90 + (i % 5) * 28;
    const h = 14 + (i % 4) * 5;
    const rg = ctx.createRadialGradient(x, y, 2, x, y, w * 0.5);
    rg.addColorStop(0, i % 2 === 0 ? 'rgba(186,230,253,0.28)' : 'rgba(8,51,68,0.26)');
    rg.addColorStop(1, 'rgba(8,145,178,0)');
    ctx.fillStyle = rg;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, h * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Crisp sunlight foam glints
  ctx.fillStyle = 'rgba(240,249,255,0.42)';
  for (let i = 0; i < 140; i += 1) {
    const x = (i * 137 + 19) % 512;
    const y = (i * 73 + 41) % 512;
    const len = 10 + (i % 6) * 5;
    ctx.fillRect(x, y, len, 1.5);
  }

  return finalizeColorTex(c, maxAniso, 4, 2);
}

/** Realistic ocean bump map for sunlight glinting across real ripples */
export function createWaterBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);

  for (let y = 0; y < 256; y += 2) {
    for (let x = 0; x < 256; x += 2) {
      const n =
        Math.sin(x * 0.08 + y * 0.05) * 0.5 +
        Math.cos(x * 0.14 - y * 0.09) * 0.35 +
        Math.sin(y * 0.22) * 0.15;
      const v = Math.floor(128 + n * 70);
      ctx.fillStyle = `rgb(${v},${v},${v})`;
      ctx.fillRect(x, y, 2, 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(5, 3);
  tex.anisotropy = maxAniso;
  return tex;
}

/** Natural coastal sand texture with micro-grains and gentle wind ripples */
export function createSandTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#E5CCA0';
  ctx.fillRect(0, 0, 512, 512);

  // Subtle dune ripples
  for (let y = 0; y < 512; y += 16) {
    ctx.fillStyle = y % 32 === 0 ? 'rgba(202,168,118,0.28)' : 'rgba(255,244,218,0.24)';
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= 512; x += 32) {
      ctx.lineTo(x, y + Math.sin(x * 0.04 + y * 0.02) * 5);
    }
    ctx.lineTo(512, y + 8);
    ctx.lineTo(0, y + 8);
    ctx.closePath();
    ctx.fill();
  }

  // Fine sand grain specks
  for (let i = 0; i < 6000; i += 1) {
    const x = (i * 197 + 13) % 512;
    const y = (i * 311 + 29) % 512;
    const light = i % 3 === 0;
    ctx.fillStyle = light ? 'rgba(255,250,235,0.45)' : 'rgba(161,128,84,0.38)';
    ctx.fillRect(x, y, 2, 2);
  }

  return finalizeColorTex(c, maxAniso, 3, 2);
}

/** Natural lush meadow grass texture for islands */
export function createGrassTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4D7C3F';
  ctx.fillRect(0, 0, 512, 512);

  // Soft sunlit vs shaded foliage patches
  for (let i = 0; i < 90; i += 1) {
    const x = (i * 113) % 512;
    const y = (i * 179) % 512;
    const r = 24 + (i % 6) * 10;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(132,188,78,0.28)' : 'rgba(42,78,34,0.28)');
    g.addColorStop(1, 'rgba(77,124,63,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Fine blade strokes
  for (let i = 0; i < 3600; i += 1) {
    const x = (i * 223 + 7) % 512;
    const y = (i * 151 + 17) % 512;
    ctx.fillStyle = i % 3 === 0 ? '#84CC16' : i % 3 === 1 ? '#3F6212' : '#65A30D';
    ctx.fillRect(x, y, 2, 5);
  }

  return finalizeColorTex(c, maxAniso, 3, 3);
}

/** Sunlit underwater caustics overlay pattern */
export function createCausticsTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(186,230,253,0.45)';
  ctx.lineWidth = 3;
  for (let i = 0; i < 42; i += 1) {
    const cx = (i * 97 + 23) % 512;
    const cy = (i * 131 + 41) % 512;
    const rx = 28 + (i % 5) * 12;
    const ry = 18 + (i % 4) * 9;
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, (i * 0.4) % Math.PI, 0, Math.PI * 2);
    ctx.stroke();
  }
  return finalizeColorTex(c, maxAniso, 3, 2);
}

/** Soft photorealistic cumulus cloud billboard sprite */
export function createCloudPuffTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 128;
  const ctx = c.getContext('2d')!;
  ctx.clearRect(0, 0, 256, 128);

  const puffs = [
    [68, 78, 44, 0.72],
    [106, 56, 52, 0.88],
    [146, 52, 48, 0.86],
    [186, 76, 42, 0.7],
    [126, 78, 56, 0.82],
  ];
  for (const [px, py, r, a] of puffs) {
    const g = ctx.createRadialGradient(px, py - r * 0.25, r * 0.1, px, py, r);
    g.addColorStop(0, `rgba(255,255,255,${a})`);
    g.addColorStop(0.6, `rgba(241,245,249,${a * 0.72})`);
    g.addColorStop(1, 'rgba(226,232,240,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(px, py, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Smooth optical solar corona disc (replaces flat yellow ball) */
export function createRealisticSunTexture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  g.addColorStop(0, 'rgba(255,255,248,1)');
  g.addColorStop(0.2, 'rgba(254,243,199,0.95)');
  g.addColorStop(0.42, 'rgba(253,186,116,0.42)');
  g.addColorStop(0.75, 'rgba(251,146,60,0.12)');
  g.addColorStop(1, 'rgba(251,146,60,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

/** Realistic overlapping feather plumage bump map for the 3D hero bird */
export function createFeatherBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#707070';
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 16; row += 1) {
    const offset = row % 2 === 0 ? 0 : 16;
    for (let col = -1; col < 9; col += 1) {
      const cx = col * 32 + offset;
      const cy = row * 16;
      const g = ctx.createRadialGradient(cx, cy + 4, 2, cx, cy + 8, 18);
      g.addColorStop(0, '#E8E8E8');
      g.addColorStop(0.65, '#9A9A9A');
      g.addColorStop(1, '#303030');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy + 8, 16, 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 2);
  tex.anisotropy = maxAniso;
  return tex;
}

function finalizeDataTex(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = maxAniso;
  return tex;
}

/** Realistic fissured hardwood tree bark (albedo + bump pair) */
export function createBarkTextures(maxAniso = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 256;
  c.height = b.height = 256;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#4A3525';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 64; i += 1) {
    const x = (i * 23 + (i % 7) * 5) % 256;
    const w = 3 + (i % 5) * 2;
    const dark = i % 3 === 0;
    ctx.fillStyle = dark ? '#2D1E13' : i % 3 === 1 ? '#5E4430' : '#6B4F37';
    bctx.fillStyle = dark ? '#282828' : i % 3 === 1 ? '#9E9E9E' : '#C6C6C6';
    for (let y = 0; y < 256; y += 8) {
      const jitter = Math.sin((y + i * 17) * 0.08) * 3;
      ctx.fillRect(x + jitter, y, w, 10);
      bctx.fillRect(x + jitter, y, w, 10);
    }
  }
  // Subtle lichen/moss specks
  for (let i = 0; i < 180; i += 1) {
    const x = (i * 97 + 11) % 256;
    const y = (i * 173 + 7) % 256;
    ctx.fillStyle = 'rgba(77,108,58,0.22)';
    ctx.fillRect(x, y, 4 + (i % 4), 3);
  }
  return {
    map: finalizeColorTex(c, maxAniso, 2, 3),
    bumpMap: finalizeDataTex(b, maxAniso, 2, 3),
  };
}

/** Realistic layered botanical foliage texture (albedo + bump pair) */
export function createFoliageTextures(maxAniso = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 256;
  c.height = b.height = 256;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#1E3A1E';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#383838';
  bctx.fillRect(0, 0, 256, 256);

  const palette = ['#234420', '#2E5924', '#3B6B2B', '#4D7D35', '#193218', '#5B8A3C'];
  for (let i = 0; i < 420; i += 1) {
    const cx = (i * 83 + (i % 13) * 19) % 256;
    const cy = (i * 149 + (i % 11) * 23) % 256;
    const rx = 8 + (i % 6) * 2.5;
    const ry = 4 + (i % 4) * 2;
    const ang = (i * 1.3) % Math.PI;
    ctx.fillStyle = palette[i % palette.length];
    ctx.beginPath();
    ctx.ellipse(cx, cy, rx, ry, ang, 0, Math.PI * 2);
    ctx.fill();

    const v = 90 + (i % 6) * 24;
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.beginPath();
    bctx.ellipse(cx, cy, rx, ry, ang, 0, Math.PI * 2);
    bctx.fill();
  }
  return {
    map: finalizeColorTex(c, maxAniso, 2, 2),
    bumpMap: finalizeDataTex(b, maxAniso, 2, 2),
  };
}

/** Realistic reptilian scale bump + mottled color texture (dinosaurs, snakes, alligators) */
export function createReptileScaleTextures(maxAniso = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 256;
  c.height = b.height = 256;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#B8B8A8';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#252525';
  bctx.fillRect(0, 0, 256, 256);

  // Subtle organic skin mottling (multiplied by material.color)
  for (let i = 0; i < 40; i += 1) {
    const x = (i * 71) % 256;
    const y = (i * 139) % 256;
    const r = 18 + (i % 4) * 10;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(60,62,48,0.34)' : 'rgba(220,215,190,0.28)');
    g.addColorStop(1, 'rgba(150,150,140,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let row = 0; row < 20; row += 1) {
    const off = (row % 2) * 8;
    for (let col = -1; col < 17; col += 1) {
      const cx = col * 16 + off;
      const cy = row * 13;
      const g = bctx.createRadialGradient(cx, cy, 1, cx, cy, 8);
      g.addColorStop(0, '#EBEBEB');
      g.addColorStop(0.7, '#8E8E8E');
      g.addColorStop(1, '#202020');
      bctx.fillStyle = g;
      bctx.beginPath();
      bctx.arc(cx, cy, 7.5, 0, Math.PI * 2);
      bctx.fill();

      ctx.strokeStyle = 'rgba(40,38,28,0.22)';
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(cx, cy, 7, 0, Math.PI * 2);
      ctx.stroke();
    }
  }
  return {
    map: finalizeColorTex(c, maxAniso, 3, 3),
    bumpMap: finalizeDataTex(b, maxAniso, 3, 3),
  };
}

/** Fine directional animal fur texture (Celsius fox, polar bear, caveman pelts) */
export function createFurTextures(maxAniso = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 256;
  c.height = b.height = 256;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#DCD8D2';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#707070';
  bctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 2400; i += 1) {
    const x = (i * 197 + 13) % 256;
    const y = (i * 127 + 29) % 256;
    const len = 8 + (i % 7);
    const lean = ((i % 5) - 2) * 0.7;
    const light = i % 2 === 0;
    ctx.strokeStyle = light ? 'rgba(255,252,248,0.34)' : 'rgba(120,108,96,0.26)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + lean, y + len);
    ctx.stroke();

    bctx.strokeStyle = light ? '#CCCCCC' : '#3C3C3C';
    bctx.lineWidth = 1.2;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x + lean, y + len);
    bctx.stroke();
  }
  return {
    map: finalizeColorTex(c, maxAniso, 2, 2),
    bumpMap: finalizeDataTex(b, maxAniso, 2, 2),
  };
}

/** Craggy stratified granite / cliff rock texture for mountains and caves */
export function createRockTextures(maxAniso = 4): {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const c = document.createElement('canvas');
  const b = document.createElement('canvas');
  c.width = b.width = 256;
  c.height = b.height = 256;
  const ctx = c.getContext('2d')!;
  const bctx = b.getContext('2d')!;

  ctx.fillStyle = '#6B6E70';
  ctx.fillRect(0, 0, 256, 256);
  bctx.fillStyle = '#808080';
  bctx.fillRect(0, 0, 256, 256);

  // Horizontal sedimentary rock strata
  for (let y = 0; y < 256; y += 6) {
    const shade = 80 + Math.floor(Math.sin(y * 0.09) * 24 + Math.cos(y * 0.23) * 14);
    ctx.fillStyle = `rgb(${shade},${shade - 2},${shade - 5})`;
    ctx.fillRect(0, y, 256, 7);
    const bv = 90 + Math.floor(Math.sin(y * 0.14) * 52);
    bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
    bctx.fillRect(0, y, 256, 7);
  }
  // Fractures & mineral grain
  for (let i = 0; i < 1800; i += 1) {
    const x = (i * 157 + 19) % 256;
    const y = (i * 223 + 7) % 256;
    const light = i % 3 === 0;
    ctx.fillStyle = light ? 'rgba(215,212,205,0.22)' : 'rgba(38,40,42,0.32)';
    ctx.fillRect(x, y, 2 + (i % 4), 2);
    bctx.fillStyle = light ? '#D8D8D8' : '#303030';
    bctx.fillRect(x, y, 2 + (i % 3), 2);
  }
  return {
    map: finalizeColorTex(c, maxAniso, 3, 2),
    bumpMap: finalizeDataTex(b, maxAniso, 3, 2),
  };
}

/** Weathered dark timber planks for the witch's swamp cabin */
export function createWoodPlankTexture(maxAniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#4E3524';
  ctx.fillRect(0, 0, 256, 256);

  for (let row = 0; row < 8; row += 1) {
    const y = row * 32;
    ctx.fillStyle = row % 2 === 0 ? '#5C3F2B' : '#462F20';
    ctx.fillRect(0, y, 256, 30);
    ctx.fillStyle = '#24170F';
    ctx.fillRect(0, y + 30, 256, 2);
    for (let i = 0; i < 40; i += 1) {
      ctx.fillStyle = i % 2 === 0 ? 'rgba(25,14,8,0.25)' : 'rgba(130,96,68,0.2)';
      ctx.fillRect(0, y + (i * 3) % 28, 256, 1.5);
    }
  }
  return finalizeColorTex(c, maxAniso, 2, 2);
}

/** Windswept Arctic snow texture with subtle glacial blue drifts */
export function createSnowTexture(maxAniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#EDF4FA';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 70; i += 1) {
    const x = (i * 113) % 512;
    const y = (i * 167) % 512;
    const w = 80 + (i % 6) * 28;
    const g = ctx.createRadialGradient(x, y, 4, x, y, w * 0.5);
    g.addColorStop(0, i % 2 === 0 ? 'rgba(195,220,242,0.42)' : 'rgba(255,255,255,0.65)');
    g.addColorStop(1, 'rgba(237,244,250,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, w * 0.5, 22 + (i % 4) * 6, 0.1, 0, Math.PI * 2);
    ctx.fill();
  }
  // Crystalline sparkle specks
  for (let i = 0; i < 1800; i += 1) {
    const x = (i * 233 + 11) % 512;
    const y = (i * 191 + 17) % 512;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.8)' : 'rgba(165,205,235,0.35)';
    ctx.fillRect(x, y, 2, 2);
  }
  return finalizeColorTex(c, maxAniso, 3, 3);
}

/** Damp earthy bayou mud & moss texture for the witch swamp */
export function createSwampMudTexture(maxAniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#38402C';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 110; i += 1) {
    const x = (i * 97 + 13) % 512;
    const y = (i * 151 + 29) % 512;
    const r = 24 + (i % 5) * 14;
    const g = ctx.createRadialGradient(x, y, 3, x, y, r);
    const col = i % 3 === 0 ? 'rgba(68,88,46,0.42)' : i % 3 === 1 ? 'rgba(46,38,26,0.45)' : 'rgba(30,44,34,0.38)';
    g.addColorStop(0, col);
    g.addColorStop(1, 'rgba(56,64,44,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 2400; i += 1) {
    const x = (i * 197 + 5) % 512;
    const y = (i * 313 + 9) % 512;
    ctx.fillStyle = i % 3 === 0 ? 'rgba(92,114,54,0.45)' : 'rgba(32,26,18,0.42)';
    ctx.fillRect(x, y, 3, 2);
  }
  return finalizeColorTex(c, maxAniso, 3, 3);
}

/** Rich earthy mossy soil & pebbles texture for cavern clearing */
export function createEarthSoilTexture(maxAniso = 4): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 512;
  const ctx = c.getContext('2d')!;
  ctx.fillStyle = '#5B4F3F';
  ctx.fillRect(0, 0, 512, 512);

  for (let i = 0; i < 100; i += 1) {
    const x = (i * 109) % 512;
    const y = (i * 163) % 512;
    const r = 22 + (i % 5) * 14;
    const g = ctx.createRadialGradient(x, y, 3, x, y, r);
    g.addColorStop(0, i % 3 === 0 ? 'rgba(84,110,58,0.38)' : i % 3 === 1 ? 'rgba(62,50,38,0.42)' : 'rgba(116,104,88,0.32)');
    g.addColorStop(1, 'rgba(91,79,63,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let i = 0; i < 3200; i += 1) {
    const x = (i * 179 + 7) % 512;
    const y = (i * 257 + 13) % 512;
    ctx.fillStyle = i % 4 === 0 ? 'rgba(148,136,118,0.4)' : 'rgba(42,35,28,0.38)';
    ctx.fillRect(x, y, 2 + (i % 2), 2);
  }
  return finalizeColorTex(c, maxAniso, 3, 3);
}

