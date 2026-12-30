import {
  BIRD_SKINS,
  BirdSkin,
  CandyKind,
  FeaturedSolarBody,
  getLevelConfig,
  GraphicsQuality,
  LevelConfig,
  OUTFIT_ITEMS,
  OutfitItem,
  PlanetVariant,
  PlatformKind,
  PowerUpType,
} from './types';

export interface RenderPlatform {
  id: number;
  x: number; // world x (center of platform relative to lane [0..laneWidth])
  y: number; // world y (0 = ocean surface, positive goes UP)
  w: number;
  h: number;
  kind: PlatformKind;
  planetVariant: PlanetVariant;
  broken: boolean;
  bounceAnim: number; // 0..1 squash wave
  hasSpring: boolean;
}

export interface RenderCandy {
  id: number;
  x: number;
  y: number;
  kind: CandyKind;
  rainbow: boolean;
  powerUp?: PowerUpType;
  phase: number;
  collected: boolean;
}

export interface RenderCoin {
  id: number;
  x: number;
  y: number;
  phase: number;
  collected: boolean;
}

export interface RenderHazard {
  id: number;
  x: number;
  y: number;
  r: number;
  kind: 'stormCloud' | 'grumpyBird' | 'meteor';
  dir: number;
  phase: number;
  telegraph: number; // >0 shows warning glint
  defeated: boolean;
}

export interface RenderParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  life: number;
  maxLife: number;
  color: string;
  shape: 'circle' | 'star' | 'drop' | 'confetti' | 'ring';
  rot: number;
  vrot: number;
}

export interface RenderFloatingText {
  x: number;
  y: number;
  text: string;
  color: string;
  life: number;
  maxLife: number;
  scale: number;
}

export interface RenderBird {
  x: number;
  y: number;
  vx: number;
  vy: number;
  facing: number; // 1 right, -1 left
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
  blinkTimer: number;
}

export interface RenderState {
  width: number;
  height: number;
  laneWidth: number;
  laneOffsetX: number;
  laneScale?: number;
  cameraY: number; // world y at bottom edge of screen
  oceanY: number; // world y of ocean surface
  time: number;
  levelBlend: number; // float 0..19
  graphics: GraphicsQuality;
  brightness: number;
  shakeX: number;
  shakeY: number;
  bird: RenderBird;
  trail: Array<{ x: number; y: number; life: number; color: string; r: number }>;
  platforms: RenderPlatform[];
  candies: RenderCandy[];
  coins: RenderCoin[];
  hazards: RenderHazard[];
  particles: RenderParticle[];
  floatingTexts: RenderFloatingText[];
  landingHint?: { x: number; y: number; dist: number; isPlanet: boolean } | null;
  partnerBird?: RenderBird | null;
  ropeTension?: number;
  localSlot?: 0 | 1 | null;
  isTitleDemo: boolean;
  splashTime: number;
}

interface Star {
  nx: number;
  ny: number;
  r: number;
  twinkle: number;
  speed: number;
  tint: string;
}

interface BgCloud {
  nx: number;
  ny: number;
  scale: number;
  speed: number;
  alpha: number;
}

const STARS: Star[] = Array.from({ length: 130 }, (_, i) => {
  const s = (n: number) => Math.abs(Math.sin(n * 12.9898 + 78.233) * 43758.5453) % 1;
  const tints = ['#FFFFFF', '#E0F2FE', '#FEF08A', '#FBCFE8', '#DDD6FE'];
  return {
    nx: s(i * 3.1),
    ny: s(i * 7.3),
    r: 0.9 + s(i * 11.7) * 2.1,
    twinkle: s(i * 5.9) * Math.PI * 2,
    speed: 1.1 + s(i * 2.3) * 2.4,
    tint: tints[i % tints.length],
  };
});

const BG_CLOUDS: BgCloud[] = Array.from({ length: 10 }, (_, i) => ({
  nx: (i * 0.19) % 1.2 - 0.1,
  ny: 0.12 + ((i * 0.27) % 0.65),
  scale: 0.65 + (i % 4) * 0.28,
  speed: 0.008 + (i % 3) * 0.005,
  alpha: 0.28 + (i % 3) * 0.12,
}));

function hexToRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '');
  const n = parseInt(clean, 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

function lerpColor(c1: string, c2: string, t: number): string {
  const [r1, g1, b1] = hexToRgb(c1);
  const [r2, g2, b2] = hexToRgb(c2);
  return `rgb(${Math.round(lerp(r1, r2, t))}, ${Math.round(lerp(g1, g2, t))}, ${Math.round(lerp(b1, b2, t))})`;
}

function getInterpolatedTheme(levelBlend: number) {
  const clamped = Math.max(0, levelBlend);
  const i0 = Math.floor(clamped);
  const i1 = i0 + 1;
  const t = clamped - i0;
  const a: LevelConfig = getLevelConfig(i0 + 1);
  const b: LevelConfig = getLevelConfig(i1 + 1);
  return {
    skyTop: lerpColor(a.skyTop, b.skyTop, t),
    skyMid: lerpColor(a.skyMid, b.skyMid, t),
    skyBottom: lerpColor(a.skyBottom, b.skyBottom, t),
    sunOpacity: lerp(a.sunOpacity, b.sunOpacity, t),
    starsOpacity: lerp(a.starsOpacity, b.starsOpacity, t),
    nebulaOpacity: lerp(a.nebulaOpacity, b.nebulaOpacity, t),
    auroraOpacity: lerp(a.auroraOpacity, b.auroraOpacity, t),
  };
}

function worldToScreenY(worldY: number, cameraY: number, height: number): number {
  return height - (worldY - cameraY);
}

function rainbowColor(time: number, offset = 0, alpha = 1): string {
  const hue = Math.round(((time * 180 + offset) % 360 + 360) % 360);
  if (alpha < 1) {
    return `hsla(${hue}, 92%, 62%, ${alpha})`;
  }
  return `hsl(${hue}, 92%, 62%)`;
}

export function renderGame(ctx: CanvasRenderingContext2D, state: RenderState): void {
  const { width, height, laneOffsetX, cameraY, time, graphics } = state;
  const theme = getInterpolatedTheme(state.levelBlend);

  ctx.save();
  ctx.translate(state.shakeX, state.shakeY);

  // 1. Sky / Space Gradient
  const skyGrad = ctx.createLinearGradient(0, 0, 0, height);
  skyGrad.addColorStop(0, theme.skyTop);
  skyGrad.addColorStop(0.55, theme.skyMid);
  skyGrad.addColorStop(1, theme.skyBottom);
  ctx.fillStyle = skyGrad;
  ctx.fillRect(-20, -20, width + 40, height + 40);

  // 2. Stars (appear progressively from level 5+)
  if (theme.starsOpacity > 0.01) {
    const count = graphics === 'low' ? 45 : graphics === 'medium' ? 85 : STARS.length;
    for (let i = 0; i < count; i += 1) {
      const s = STARS[i];
      const sx = s.nx * width;
      const sy = ((s.ny * height + cameraY * 0.04) % (height + 40) + (height + 40)) % (height + 40) - 20;
      const tw = 0.55 + 0.45 * Math.sin(time * s.speed + s.twinkle);
      ctx.globalAlpha = theme.starsOpacity * tw;
      ctx.fillStyle = s.tint;
      ctx.beginPath();
      ctx.arc(sx, sy, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // 3. Cosmic Nebula & Galaxy Backdrop (high altitude / universe)
  if (theme.nebulaOpacity > 0.02 && graphics !== 'low') {
    drawNebulaBackdrop(ctx, width, height, time, theme.nebulaOpacity, state.levelBlend >= 18);
  }

  // 4. Entire Solar System Hero Bodies (Levels 11-20 & Infinite Universe!)
  if (state.levelBlend >= 9.4 && graphics !== 'low') {
    const activeCfg = getLevelConfig(Math.round(state.levelBlend) + 1);
    const spaceFade = Math.min(1, (state.levelBlend - 9.4) / 1.4);
    drawFeaturedSolarBody(
      ctx,
      width,
      height,
      time,
      spaceFade,
      cameraY,
      activeCfg.featuredBody
    );
  }

  // 5. Aurora ribbons (twilight / stratosphere)
  if (theme.auroraOpacity > 0.03 && graphics !== 'low') {
    drawAurora(ctx, width, height, time, theme.auroraOpacity);
  }

  // 6. Sun (sunny & sunset levels)
  if (theme.sunOpacity > 0.02) {
    const sunProgress = Math.min(1, state.levelBlend / 8);
    const sunX = width * (0.22 + sunProgress * 0.08);
    const sunY = height * (0.2 + sunProgress * 0.58);
    const sunR = Math.min(width, height) * 0.095;
    drawSun(ctx, sunX, sunY, sunR, time, theme.sunOpacity, sunProgress, graphics !== 'low');
  }

  // 7. Distant fluffy background clouds & seagulls (sunny & twilight)
  if (state.levelBlend < 11.5) {
    const bgCloudAlpha = Math.max(0, Math.min(1, (11.5 - state.levelBlend) / 2.5));
    for (const c of BG_CLOUDS) {
      const cx = ((c.nx + time * c.speed) % 1.3 - 0.15) * width;
      const cy = ((c.ny * height + cameraY * 0.08) % (height * 1.1));
      ctx.globalAlpha = c.alpha * bgCloudAlpha;
      const tint = state.levelBlend > 5 ? '#FED7AA' : '#FFFFFF';
      drawSoftBgCloud(ctx, cx, cy, 52 * c.scale, tint);
    }
    ctx.globalAlpha = 1;

    // Gentle distant seagulls in sunny skies (levels 1-6)
    if (state.levelBlend < 5.5 && graphics !== 'low') {
      drawDistantSeagulls(ctx, width, height, time, Math.max(0, 1 - state.levelBlend / 5.5));
    }
  }

  // 7b. Distant shooting comets in space (levels 12+)
  if (state.levelBlend >= 11.5 && graphics !== 'low') {
    drawShootingComets(ctx, width, height, time, Math.min(1, (state.levelBlend - 11.5) / 2));
  }

  // 8. World lane entities (clouds/planets, coins, candies, hazards, trail, bird, particles)
  ctx.save();
  ctx.translate(laneOffsetX, 0);
  if (state.laneScale && state.laneScale !== 1) {
    ctx.scale(state.laneScale, 1);
  }

  // Platforms (clouds & planets)
  for (const p of state.platforms) {
    if (p.broken) continue;
    const sy = worldToScreenY(p.y, cameraY, height);
    if (sy < -140 || sy > height + 140) continue;
    if (p.kind === 'planet') {
      drawPlanetPlatform(ctx, p, sy, time, graphics);
    } else {
      drawCloudPlatform(ctx, p, sy, state.levelBlend, graphics);
    }
  }

  // Coins
  for (const coin of state.coins) {
    if (coin.collected) continue;
    const sy = worldToScreenY(coin.y + Math.sin(time * 3.8 + coin.phase) * 5, cameraY, height);
    if (sy < -50 || sy > height + 50) continue;
    drawCoin(ctx, coin.x, sy, time + coin.phase, graphics !== 'low');
  }

  // Candies (normal & rainbow special!)
  for (const candy of state.candies) {
    if (candy.collected) continue;
    const sy = worldToScreenY(candy.y + Math.sin(time * 3.2 + candy.phase) * 6, cameraY, height);
    if (sy < -60 || sy > height + 60) continue;
    drawCandy(ctx, candy.x, sy, candy.kind, candy.rainbow, candy.powerUp, time + candy.phase, graphics);
  }

  // Hazards
  for (const h of state.hazards) {
    if (h.defeated) continue;
    const sy = worldToScreenY(h.y, cameraY, height);
    if (sy < -100 || sy > height + 100) continue;
    drawHazard(ctx, h, sy, time);
  }

  // Motion trail (power-ups & high bounces)
  for (const t of state.trail) {
    const sy = worldToScreenY(t.y, cameraY, height);
    ctx.globalAlpha = Math.max(0, t.life) * 0.72;
    ctx.fillStyle = t.color;
    ctx.beginPath();
    ctx.arc(t.x, sy, t.r * Math.max(0.2, t.life), 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Subtle landing shadow ring beneath falling bird
  if (state.landingHint && graphics !== 'low') {
    const hsy = worldToScreenY(state.landingHint.y, cameraY, height);
    const proximity = Math.max(0, Math.min(1, 1 - state.landingHint.dist / 240));
    if (proximity > 0.08 && hsy > -20 && hsy < height + 20) {
      ctx.save();
      ctx.globalAlpha = proximity * 0.32;
      ctx.fillStyle = state.landingHint.isPlanet ? '#E0E7FF' : '#0F172A';
      ctx.beginPath();
      ctx.ellipse(state.landingHint.x, hsy + 2, 10 + proximity * 14, 3 + proximity * 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  }

  // Multiplayer rope connecting both birds (drawn behind birds for clean overlap)
  const birdScreenY = worldToScreenY(state.bird.y, cameraY, height);
  const partnerScreenY = state.partnerBird ? worldToScreenY(state.partnerBird.y, cameraY, height) : null;
  if (state.partnerBird && partnerScreenY !== null) {
    drawLinkedRope(
      ctx,
      state.bird.x,
      birdScreenY + 8,
      state.partnerBird.x,
      partnerScreenY + 8,
      state.ropeTension ?? 0,
      time
    );
  }

  // Partner bird (multiplayer!)
  if (state.partnerBird && partnerScreenY !== null && partnerScreenY > -120 && partnerScreenY < height + 140) {
    drawBirdEntity(ctx, state.partnerBird, partnerScreenY, time, graphics);
    if (state.localSlot !== null && state.localSlot !== undefined) {
      drawPlayerTag(ctx, state.partnerBird.x, partnerScreenY - 36, state.localSlot === 0 ? 'P2' : 'P1', false);
    }
  }

  // Primary bird!
  if (birdScreenY > -120 && birdScreenY < height + 140) {
    drawBirdEntity(ctx, state.bird, birdScreenY, time, graphics);
    if (state.localSlot !== null && state.localSlot !== undefined) {
      drawPlayerTag(ctx, state.bird.x, birdScreenY - 36, state.localSlot === 0 ? 'P1' : 'P2', true);
    }
  }

  // Particles
  for (const pt of state.particles) {
    const sy = worldToScreenY(pt.y, cameraY, height);
    const alpha = Math.max(0, pt.life / pt.maxLife);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.translate(pt.x, sy);
    ctx.rotate(pt.rot);
    if (pt.shape === 'circle' || pt.shape === 'drop') {
      ctx.fillStyle = pt.color;
      ctx.beginPath();
      if (pt.shape === 'drop') {
        ctx.ellipse(0, 0, pt.size * 0.75, pt.size * 1.25, 0, 0, Math.PI * 2);
      } else {
        ctx.arc(0, 0, pt.size, 0, Math.PI * 2);
      }
      ctx.fill();
    } else if (pt.shape === 'confetti') {
      ctx.fillStyle = pt.color;
      ctx.fillRect(-pt.size, -pt.size * 0.45, pt.size * 2, pt.size * 0.9);
    } else if (pt.shape === 'star') {
      ctx.fillStyle = pt.color;
      drawStarPath(ctx, 0, 0, 5, pt.size * 1.25, pt.size * 0.55);
      ctx.fill();
    } else if (pt.shape === 'ring') {
      ctx.strokeStyle = pt.color;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, pt.size * (1.8 - alpha * 0.9), 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  // Floating Texts (+10, Energia!, Barreira!, etc.)
  for (const ft of state.floatingTexts) {
    const sy = worldToScreenY(ft.y, cameraY, height);
    const alpha = Math.min(1, (ft.life / ft.maxLife) * 1.5);
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.font = `700 ${Math.round(17 * ft.scale)}px "Fredoka", sans-serif`;
    ctx.textAlign = 'center';
    ctx.lineWidth = 4;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.78)';
    ctx.strokeText(ft.text, ft.x, sy);
    ctx.fillStyle = ft.color;
    ctx.fillText(ft.text, ft.x, sy);
    ctx.restore();
  }

  ctx.restore(); // end laneOffsetX

  // 9. Ocean Water at the bottom (visible near sea level & when falling!)
  const oceanScreenY = worldToScreenY(state.oceanY, cameraY, height);
  if (oceanScreenY < height + 80) {
    drawOcean(ctx, width, height, Math.max(height - 260, oceanScreenY), time, state.levelBlend, graphics);
  } else if (state.bird.vy < -180 && !state.isTitleDemo) {
    // Subtle shimmering blue horizon warning when plunging fast
    const danger = Math.min(0.45, (-state.bird.vy - 180) / 900);
    const warnGrad = ctx.createLinearGradient(0, height - 70, 0, height);
    warnGrad.addColorStop(0, 'rgba(14, 165, 233, 0)');
    warnGrad.addColorStop(1, `rgba(14, 165, 233, ${danger})`);
    ctx.fillStyle = warnGrad;
    ctx.fillRect(0, height - 70, width, 70);
  }

  // 10. Scene brightness / light control (Opções -> Luz do jogo)
  if (Math.abs(state.brightness - 1) > 0.02) {
    if (state.brightness < 1) {
      ctx.fillStyle = `rgba(6, 10, 24, ${(1 - state.brightness) * 0.78})`;
      ctx.fillRect(0, 0, width, height);
    } else {
      ctx.fillStyle = `rgba(255, 252, 240, ${(state.brightness - 1) * 0.36})`;
      ctx.fillRect(0, 0, width, height);
    }
  }

  ctx.restore();
}

function drawSun(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  time: number,
  opacity: number,
  sunsetT: number,
  drawRays: boolean
): void {
  ctx.save();
  ctx.globalAlpha = opacity;
  const glow = ctx.createRadialGradient(x, y, r * 0.3, x, y, r * 2.8);
  const coreColor = lerpColor('#FFF5B8', '#FFBC6B', sunsetT);
  const rimColor = lerpColor('#FFD166', '#F97316', sunsetT);
  glow.addColorStop(0, 'rgba(255, 243, 176, 0.9)');
  glow.addColorStop(0.45, sunsetT > 0.4 ? 'rgba(251, 146, 60, 0.35)' : 'rgba(255, 214, 102, 0.35)');
  glow.addColorStop(1, 'rgba(255, 214, 102, 0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x, y, r * 2.8, 0, Math.PI * 2);
  ctx.fill();

  if (drawRays) {
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(time * 0.12);
    ctx.fillStyle = sunsetT > 0.4 ? 'rgba(255, 196, 120, 0.16)' : 'rgba(255, 248, 196, 0.22)';
    const rays = 12;
    for (let i = 0; i < rays; i += 1) {
      ctx.rotate((Math.PI * 2) / rays);
      ctx.beginPath();
      ctx.moveTo(-r * 0.18, r * 1.15);
      ctx.lineTo(r * 0.18, r * 1.15);
      ctx.lineTo(0, r * 2.15);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  }

  const body = ctx.createRadialGradient(x - r * 0.2, y - r * 0.2, r * 0.1, x, y, r);
  body.addColorStop(0, coreColor);
  body.addColorStop(1, rimColor);
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawAurora(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  opacity: number
): void {
  ctx.save();
  ctx.globalAlpha = opacity * 0.42;
  const bands = [
    { yBase: height * 0.26, amp: 24, color: '#2DD4BF', speed: 0.6 },
    { yBase: height * 0.36, amp: 30, color: '#818CF8', speed: 0.45 },
  ];
  for (const b of bands) {
    const grad = ctx.createLinearGradient(0, b.yBase - 60, 0, b.yBase + 60);
    grad.addColorStop(0, 'rgba(45,212,191,0)');
    grad.addColorStop(0.5, b.color);
    grad.addColorStop(1, 'rgba(129,140,248,0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, b.yBase + 70);
    for (let x = 0; x <= width; x += 36) {
      const y = b.yBase + Math.sin(x * 0.008 + time * b.speed) * b.amp;
      ctx.lineTo(x, y - 35);
    }
    ctx.lineTo(width, b.yBase + 70);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

function drawNebulaBackdrop(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  opacity: number,
  showGalaxy: boolean
): void {
  ctx.save();
  ctx.globalAlpha = opacity * 0.55;
  const puffs = [
    { x: width * 0.22, y: height * 0.28, r: Math.max(width, height) * 0.36, c: 'rgba(124, 58, 237, 0.36)' },
    { x: width * 0.78, y: height * 0.58, r: Math.max(width, height) * 0.38, c: 'rgba(236, 72, 153, 0.28)' },
    { x: width * 0.55, y: height * 0.18, r: Math.max(width, height) * 0.3, c: 'rgba(14, 165, 233, 0.26)' },
  ];
  for (const p of puffs) {
    const g = ctx.createRadialGradient(p.x, p.y, 10, p.x, p.y, p.r);
    g.addColorStop(0, p.c);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Swirling cosmic galaxy for Level 20!
  if (showGalaxy) {
    const gx = width * 0.5;
    const gy = height * 0.34;
    ctx.save();
    ctx.translate(gx, gy);
    ctx.rotate(time * 0.08);
    ctx.globalAlpha = opacity * 0.42;
    for (let arm = 0; arm < 3; arm += 1) {
      ctx.rotate((Math.PI * 2) / 3);
      ctx.strokeStyle = arm === 0 ? '#E879F9' : arm === 1 ? '#38BDF8' : '#FDE047';
      ctx.lineWidth = 10;
      ctx.lineCap = 'round';
      ctx.beginPath();
      for (let t = 0; t < 1; t += 0.06) {
        const ang = t * 2.4;
        const rad = 16 + t * Math.min(width, height) * 0.24;
        const px = Math.cos(ang) * rad;
        const py = Math.sin(ang) * rad * 0.62;
        if (t === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }
    const core = ctx.createRadialGradient(0, 0, 2, 0, 0, 50);
    core.addColorStop(0, '#FFFFFF');
    core.addColorStop(0.5, 'rgba(244, 114, 182, 0.7)');
    core.addColorStop(1, 'rgba(244, 114, 182, 0)');
    ctx.fillStyle = core;
    ctx.beginPath();
    ctx.arc(0, 0, 50, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.restore();
}

function drawFeaturedSolarBody(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  alpha: number,
  cameraY: number,
  body: FeaturedSolarBody
): void {
  if (body === 'none' || body === 'galaxy') {
    // Draw a tasteful distant Solar System lineup arc in deep Universe levels
    if (body === 'galaxy') {
      ctx.save();
      ctx.globalAlpha = alpha * 0.52;
      const miniBodies: Array<{ c: string; r: number; ring?: boolean }> = [
        { c: '#FACC15', r: 9 },
        { c: '#CBD5E1', r: 3.5 },
        { c: '#FBBF24', r: 4.5 },
        { c: '#38BDF8', r: 5 },
        { c: '#F97316', r: 4.2 },
        { c: '#FDBA74', r: 8.5 },
        { c: '#FDE68A', r: 7, ring: true },
        { c: '#67E8F9', r: 5.5 },
        { c: '#3B82F6', r: 5.2 },
        { c: '#C4B5FD', r: 3 },
      ];
      const baseY = height * 0.68;
      miniBodies.forEach((m, i) => {
        const px = width * (0.1 + (i / (miniBodies.length - 1)) * 0.8);
        const py = baseY + Math.sin(i * 0.55 + time * 0.3) * 14;
        if (m.ring) {
          ctx.strokeStyle = 'rgba(253, 224, 71, 0.7)';
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.ellipse(px, py, m.r * 1.9, m.r * 0.5, -0.25, 0, Math.PI * 2);
          ctx.stroke();
        }
        ctx.fillStyle = m.c;
        ctx.beginPath();
        ctx.arc(px, py, m.r, 0, Math.PI * 2);
        ctx.fill();
      });
      ctx.restore();
    }
    return;
  }

  const cx = width * 0.76;
  const cy = height * 0.28 + Math.sin(time * 0.35 + cameraY * 0.001) * 9;
  const r = Math.min(width, height) * (body === 'sun' || body === 'jupiter' || body === 'saturn' ? 0.145 : 0.11);

  ctx.save();
  ctx.globalAlpha = alpha * 0.86;
  ctx.translate(cx, cy);

  if (body === 'sun') {
    const corona = ctx.createRadialGradient(0, 0, r * 0.4, 0, 0, r * 2.1);
    corona.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
    corona.addColorStop(0.45, 'rgba(249, 115, 22, 0.45)');
    corona.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = corona;
    ctx.beginPath();
    ctx.arc(0, 0, r * 2.1, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#FEF9C3');
    g.addColorStop(0.55, '#FACC15');
    g.addColorStop(1, '#EA580C');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
  } else if (body === 'mercury') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#E2E8F0');
    g.addColorStop(1, '#475569');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(51, 65, 85, 0.45)';
    ctx.beginPath();
    ctx.arc(-r * 0.3, -r * 0.15, r * 0.18, 0, Math.PI * 2);
    ctx.arc(r * 0.25, r * 0.2, r * 0.22, 0, Math.PI * 2);
    ctx.arc(r * 0.18, -r * 0.38, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  } else if (body === 'venus') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#FEF3C7');
    g.addColorStop(0.6, '#F59E0B');
    g.addColorStop(1, '#92400E');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.strokeStyle = 'rgba(255, 251, 235, 0.38)';
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.moveTo(-r * 1.2, -r * 0.25);
    ctx.quadraticCurveTo(0, -r * 0.5, r * 1.2, -r * 0.15);
    ctx.moveTo(-r * 1.2, r * 0.28);
    ctx.quadraticCurveTo(0, r * 0.05, r * 1.2, r * 0.35);
    ctx.stroke();
    ctx.restore();
  } else if (body === 'earth') {
    const glow = ctx.createRadialGradient(0, 0, r * 0.85, 0, 0, r * 1.35);
    glow.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
    glow.addColorStop(1, 'rgba(56, 189, 248, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.35, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#38BDF8');
    g.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = '#22C55E';
    ctx.beginPath();
    ctx.arc(-r * 0.28, -r * 0.18, r * 0.38, 0, Math.PI * 2);
    ctx.arc(r * 0.32, r * 0.25, r * 0.34, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.48)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.1, -r * 0.55, r * 0.45, r * 0.12, 0.2, 0, Math.PI * 2);
    ctx.ellipse(r * 0.15, r * 0.08, r * 0.5, r * 0.1, -0.1, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    // Orbiting Moon
    const mx = Math.cos(time * 0.65) * r * 1.55;
    const my = Math.sin(time * 0.65) * r * 0.52;
    ctx.fillStyle = '#E2E8F0';
    ctx.beginPath();
    ctx.arc(mx, my, r * 0.24, 0, Math.PI * 2);
    ctx.fill();
  } else if (body === 'mars') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#FB923C');
    g.addColorStop(1, '#7C2D12');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.72)';
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.9, r * 0.55, r * 0.22, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(124, 45, 18, 0.45)';
    ctx.beginPath();
    ctx.arc(r * 0.28, r * 0.15, r * 0.26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (body === 'jupiter') {
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#FED7AA');
    g.addColorStop(1, '#7C2D12');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.save();
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.clip();
    ctx.fillStyle = 'rgba(194, 65, 12, 0.48)';
    ctx.fillRect(-r, -r * 0.55, r * 2, r * 0.2);
    ctx.fillRect(-r, -r * 0.12, r * 2, r * 0.22);
    ctx.fillRect(-r, r * 0.38, r * 2, r * 0.18);
    // Great Red Spot
    ctx.fillStyle = '#DC2626';
    ctx.beginPath();
    ctx.ellipse(r * 0.22, r * 0.24, r * 0.24, r * 0.14, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  } else if (body === 'saturn') {
    ctx.rotate(-0.26);
    ctx.strokeStyle = 'rgba(253, 224, 71, 0.52)';
    ctx.lineWidth = r * 0.2;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.95, r * 0.45, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#FEF08A');
    g.addColorStop(1, '#B45309');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(254, 240, 138, 0.78)';
    ctx.lineWidth = r * 0.16;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.95, r * 0.45, 0, 0, Math.PI);
    ctx.stroke();
  } else if (body === 'uranus') {
    ctx.rotate(1.1);
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.5)';
    ctx.lineWidth = r * 0.08;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.32, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    const g = ctx.createRadialGradient(-r * 0.25, -r * 0.25, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#CFFAFE');
    g.addColorStop(1, '#0891B2');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(165, 243, 252, 0.7)';
    ctx.lineWidth = r * 0.08;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.65, r * 0.32, 0, 0, Math.PI);
    ctx.stroke();
  } else if (body === 'neptune') {
    const glow = ctx.createRadialGradient(0, 0, r * 0.8, 0, 0, r * 1.45);
    glow.addColorStop(0, 'rgba(96, 165, 250, 0.42)');
    glow.addColorStop(1, 'rgba(96, 165, 250, 0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(0, 0, r * 1.45, 0, Math.PI * 2);
    ctx.fill();
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#60A5FA');
    g.addColorStop(1, '#1E3A8A');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(219, 234, 254, 0.35)';
    ctx.beginPath();
    ctx.ellipse(-r * 0.15, r * 0.1, r * 0.55, r * 0.12, -0.1, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Pluto (icy violet-slate dwarf planet)
    const g = ctx.createRadialGradient(-r * 0.3, -r * 0.3, r * 0.1, 0, 0, r);
    g.addColorStop(0, '#E9D5FF');
    g.addColorStop(0.6, '#A78BFA');
    g.addColorStop(1, '#4C1D95');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(-r * 0.18, r * 0.15, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawSoftBgCloud(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, color: string): void {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.arc(x, y, r * 0.58, 0, Math.PI * 2);
  ctx.arc(x - r * 0.48, y + r * 0.14, r * 0.42, 0, Math.PI * 2);
  ctx.arc(x + r * 0.5, y + r * 0.12, r * 0.46, 0, Math.PI * 2);
  ctx.fill();
}

function drawDistantSeagulls(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  alpha: number
): void {
  ctx.save();
  ctx.strokeStyle = `rgba(255, 255, 255, ${0.58 * alpha})`;
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 4; i += 1) {
    const x = (((i * 0.27 + time * (0.025 + i * 0.004)) % 1.2) - 0.1) * width;
    const y = height * (0.18 + (i % 3) * 0.13) + Math.sin(time * 1.4 + i * 2) * 10;
    const wing = Math.sin(time * 5.2 + i * 1.9) * 5;
    const span = 8 + (i % 2) * 3;
    ctx.beginPath();
    ctx.moveTo(x - span, y + wing);
    ctx.quadraticCurveTo(x - span * 0.4, y - 5, x, y);
    ctx.quadraticCurveTo(x + span * 0.4, y - 5, x + span, y + wing);
    ctx.stroke();
  }
  ctx.restore();
}

function drawShootingComets(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  time: number,
  alpha: number
): void {
  ctx.save();
  for (let i = 0; i < 2; i += 1) {
    const cycle = (time * 0.26 + i * 0.53) % 1;
    if (cycle > 0.38) continue;
    const p = cycle / 0.38;
    const startX = i === 0 ? width * 0.92 : width * 0.62;
    const startY = i === 0 ? height * 0.08 : height * 0.22;
    const x = startX - p * width * 0.55;
    const y = startY + p * height * 0.32;
    const fade = Math.sin(p * Math.PI) * alpha * 0.85;
    const grad = ctx.createLinearGradient(x, y, x + 78, y - 44);
    grad.addColorStop(0, `rgba(255, 255, 255, ${fade})`);
    grad.addColorStop(0.35, `rgba(125, 211, 252, ${fade * 0.65})`);
    grad.addColorStop(1, 'rgba(125, 211, 252, 0)');
    ctx.strokeStyle = grad;
    ctx.lineWidth = 2.6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + 78, y - 44);
    ctx.stroke();
    ctx.fillStyle = `rgba(255, 255, 255, ${fade})`;
    ctx.beginPath();
    ctx.arc(x, y, 2.4, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOcean(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  ySurface: number,
  time: number,
  levelBlend: number,
  graphics: GraphicsQuality
): void {
  const darkT = Math.min(1, levelBlend / 12);
  const backColor = lerpColor('#0284C7', '#0F172A', darkT);
  const midColor = lerpColor('#06B6D4', '#0E3A5D', darkT);
  const frontColor = lerpColor('#0369A1', '#08203E', darkT);

  const drawWaveLayer = (yOff: number, amp: number, freq: number, speed: number, color: string, foam: boolean) => {
    ctx.beginPath();
    ctx.moveTo(-20, height + 40);
    for (let x = -20; x <= width + 30; x += 24) {
      const y =
        ySurface +
        yOff +
        Math.sin(x * freq + time * speed) * amp +
        Math.cos(x * freq * 0.5 - time * speed * 0.7) * (amp * 0.45);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(width + 30, height + 40);
    ctx.closePath();
    ctx.fillStyle = color;
    ctx.fill();

    if (foam) {
      ctx.beginPath();
      for (let x = -20; x <= width + 30; x += 24) {
        const y =
          ySurface +
          yOff +
          Math.sin(x * freq + time * speed) * amp +
          Math.cos(x * freq * 0.5 - time * speed * 0.7) * (amp * 0.45);
        if (x === -20) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.strokeStyle = darkT > 0.5 ? 'rgba(186, 230, 253, 0.55)' : 'rgba(255, 255, 255, 0.85)';
      ctx.lineWidth = 4;
      ctx.stroke();
    }
  };

  if (graphics !== 'low') {
    drawWaveLayer(-10, 7, 0.014, 1.8, backColor, false);
  }
  drawWaveLayer(0, 9, 0.018, -2.4, midColor, true);
  drawWaveLayer(18, 7, 0.022, 3.0, frontColor, false);

  // Sun sparkles on the waves in sunny levels
  if (darkT < 0.7 && graphics !== 'low') {
    ctx.fillStyle = 'rgba(255, 255, 255, 0.65)';
    for (let i = 0; i < 8; i += 1) {
      const sx = ((i * width) / 8 + time * 18) % width;
      const sy = ySurface + 10 + (i % 3) * 14;
      const w = 12 + Math.sin(time * 4 + i) * 6;
      ctx.fillRect(sx, sy, w, 2.5);
    }
  }
}

function drawCloudPlatform(
  ctx: CanvasRenderingContext2D,
  p: RenderPlatform,
  sy: number,
  levelBlend: number,
  graphics: GraphicsQuality
): void {
  const bounceDrop = p.bounceAnim * 9;
  const cx = p.x;
  const cy = sy + p.h * 0.5 + bounceDrop;
  const rx = p.w * 0.5;
  const ry = p.h * 0.58;

  ctx.save();

  // Color mood
  const sunsetT = Math.max(0, Math.min(1, (levelBlend - 4) / 4));
  let topColor = '#FFFFFF';
  let shadeColor = lerpColor('#CFE8FA', '#F4B6A4', sunsetT);
  if (p.kind === 'moving') {
    topColor = '#E0F2FE';
    shadeColor = '#7DD3FC';
  } else if (p.kind === 'fragile') {
    topColor = '#FEF3C7';
    shadeColor = '#F59E0B';
  } else if (p.kind === 'spring') {
    topColor = '#ECFDF5';
    shadeColor = '#6EE7B7';
  }

  // Soft shadow underneath cloud
  if (graphics === 'high') {
    ctx.fillStyle = 'rgba(15, 23, 42, 0.14)';
    ctx.beginPath();
    ctx.ellipse(cx, cy + ry * 0.9, rx * 0.85, ry * 0.45, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  // Cloud body puffs
  const drawPuffs = (yShift: number, color: string) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.roundRect(cx - rx * 0.86, cy - ry * 0.25 + yShift, p.w * 0.86, ry * 1.15, ry * 0.58);
    ctx.arc(cx - rx * 0.56, cy + yShift + 1, ry * 0.78, 0, Math.PI * 2);
    ctx.arc(cx - rx * 0.18, cy - ry * 0.34 + yShift, ry * 0.92, 0, Math.PI * 2);
    ctx.arc(cx + rx * 0.22, cy - ry * 0.28 + yShift, ry * 0.88, 0, Math.PI * 2);
    ctx.arc(cx + rx * 0.56, cy + yShift + 1, ry * 0.74, 0, Math.PI * 2);
    ctx.fill();
  };

  drawPuffs(3, shadeColor);
  drawPuffs(0, topColor);

  // Subtle crack marks on fragile cloud
  if (p.kind === 'fragile') {
    ctx.strokeStyle = 'rgba(180, 83, 9, 0.65)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - 12, cy - 6);
    ctx.lineTo(cx - 3, cy + 2);
    ctx.lineTo(cx + 6, cy - 4);
    ctx.lineTo(cx + 12, cy + 5);
    ctx.stroke();
  }

  // Side arrow ticks on moving clouds
  if (p.kind === 'moving') {
    ctx.fillStyle = 'rgba(2, 132, 199, 0.65)';
    ctx.beginPath();
    ctx.moveTo(cx - rx * 0.52, cy);
    ctx.lineTo(cx - rx * 0.34, cy - 4);
    ctx.lineTo(cx - rx * 0.34, cy + 4);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + rx * 0.52, cy);
    ctx.lineTo(cx + rx * 0.34, cy - 4);
    ctx.lineTo(cx + rx * 0.34, cy + 4);
    ctx.closePath();
    ctx.fill();
  }

  // Spring pad mushroom / candy coil on top
  if (p.hasSpring || p.kind === 'spring') {
    const sx = cx;
    const baseY = sy + bounceDrop;
    ctx.strokeStyle = '#047857';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(sx - 8, baseY);
    ctx.lineTo(sx + 8, baseY - 5);
    ctx.lineTo(sx - 8, baseY - 10);
    ctx.lineTo(sx + 8, baseY - 13);
    ctx.stroke();

    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#B45309';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(sx - 15, baseY - 20, 30, 8, 4);
    ctx.fill();
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlanetPlatform(
  ctx: CanvasRenderingContext2D,
  p: RenderPlatform,
  sy: number,
  time: number,
  graphics: GraphicsQuality
): void {
  const bounceDrop = p.bounceAnim * 8;
  const cx = p.x;
  const r = p.w * 0.36;
  const cy = sy + r * 0.48 + bounceDrop;

  const palette: Record<PlanetVariant, { c1: string; c2: string; band: string; ring?: string }> = {
    earth: { c1: '#38BDF8', c2: '#1D4ED8', band: '#22C55E' },
    mars: { c1: '#FB923C', c2: '#9A3412', band: '#C2410C' },
    saturn: { c1: '#FDE68A', c2: '#B45309', band: '#F59E0B', ring: '#FDE047' },
    jupiter: { c1: '#FDBA74', c2: '#7C2D12', band: '#FED7AA' },
    neptune: { c1: '#60A5FA', c2: '#1E3A8A', band: '#93C5FD' },
    venus: { c1: '#FACC15', c2: '#A16207', band: '#FEF08A' },
    moon: { c1: '#E2E8F0', c2: '#64748B', band: '#94A3B8' },
    nebula: { c1: '#E879F9', c2: '#581C87', band: '#38BDF8', ring: '#67E8F9' },
  };

  const info = palette[p.planetVariant];
  ctx.save();

  // Back glow
  if (graphics !== 'low') {
    const glow = ctx.createRadialGradient(cx, cy, r * 0.65, cx, cy, r * 1.48);
    glow.addColorStop(0, `${info.c1}55`);
    glow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(cx, cy, r * 1.48, 0, Math.PI * 2);
    ctx.fill();
  }

  // Ring back half
  if (info.ring) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.strokeStyle = info.ring;
    ctx.globalAlpha = 0.72;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.72, r * 0.42, 0, Math.PI, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  // Planet sphere
  const grad = ctx.createRadialGradient(cx - r * 0.35, cy - r * 0.35, r * 0.15, cx, cy, r);
  grad.addColorStop(0, info.c1);
  grad.addColorStop(1, info.c2);
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 1.18, r * 0.62, 0, 0, Math.PI * 2);
  ctx.fill();

  // Surface details clipped to sphere
  ctx.save();
  ctx.beginPath();
  ctx.ellipse(cx, cy, r * 1.18, r * 0.62, 0, 0, Math.PI * 2);
  ctx.clip();

  ctx.fillStyle = info.band;
  ctx.globalAlpha = 0.55;
  if (p.planetVariant === 'jupiter' || p.planetVariant === 'saturn' || p.planetVariant === 'neptune') {
    ctx.fillRect(cx - r * 1.3, cy - r * 0.25, r * 2.6, r * 0.16);
    ctx.fillRect(cx - r * 1.3, cy + r * 0.08, r * 2.6, r * 0.14);
  } else if (p.planetVariant === 'earth') {
    ctx.beginPath();
    ctx.arc(cx - r * 0.4, cy - r * 0.1, r * 0.34, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.35, cy + r * 0.15, r * 0.32, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Craters
    ctx.beginPath();
    ctx.arc(cx - r * 0.42, cy - r * 0.05, r * 0.18, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.25, cy + r * 0.12, r * 0.22, 0, Math.PI * 2);
    ctx.arc(cx + r * 0.52, cy - r * 0.2, r * 0.12, 0, Math.PI * 2);
    ctx.fill();
  }

  // Rim highlight for landing clarity
  ctx.globalAlpha = 0.5;
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.ellipse(cx, cy + 2, r * 1.15, r * 0.58, 0, Math.PI * 1.1, Math.PI * 1.9);
  ctx.stroke();
  ctx.restore();

  // Ring front half
  if (info.ring) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-0.14);
    ctx.strokeStyle = info.ring;
    ctx.globalAlpha = 0.88;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.ellipse(0, 0, r * 1.72, r * 0.42, 0, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  // Spring thruster on top
  if (p.hasSpring || p.kind === 'spring') {
    const pulse = 0.85 + Math.sin(time * 8) * 0.15;
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath();
    ctx.ellipse(cx, sy - 6 + bounceDrop, 16 * pulse, 6, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.ellipse(cx, sy - 6 + bounceDrop, 9 * pulse, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawCoin(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  t: number,
  glow: boolean
): void {
  const spinX = Math.max(0.28, Math.abs(Math.cos(t * 2.8)));
  ctx.save();
  ctx.translate(x, y);
  if (glow) {
    ctx.fillStyle = 'rgba(250, 204, 21, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 17, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.scale(spinX, 1);
  ctx.fillStyle = '#D97706';
  ctx.beginPath();
  ctx.arc(0, 0, 12.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FACC15';
  ctx.beginPath();
  ctx.arc(0, 0, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#FEF08A';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 0, 7, 0, Math.PI * 2);
  ctx.stroke();

  // Inner star glint
  ctx.fillStyle = '#FEF9C3';
  ctx.beginPath();
  ctx.arc(-2.5, -2.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawCandy(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  kind: CandyKind,
  rainbow: boolean,
  powerUp: PowerUpType | undefined,
  t: number,
  graphics: GraphicsQuality
): void {
  ctx.save();
  ctx.translate(x, y);

  // Rainbow superpower aura!
  if (rainbow) {
    const auraColor =
      powerUp === 'shield' ? '#38BDF8' : powerUp === 'superJump' ? '#F472B6' : '#FACC15';
    const pulse = 1 + Math.sin(t * 6) * 0.14;
    if (graphics !== 'low') {
      const grad = ctx.createRadialGradient(0, 0, 8, 0, 0, 32 * pulse);
      grad.addColorStop(0, rainbowColor(t, 0, 0.54));
      grad.addColorStop(0.55, `${auraColor}44`);
      grad.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.arc(0, 0, 32 * pulse, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.strokeStyle = rainbowColor(t, 90);
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(0, 0, 21 * pulse, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.rotate(Math.sin(t * 2.2) * 0.12);

  if (kind === 'donut') {
    // Dough base
    ctx.fillStyle = '#D97706';
    ctx.beginPath();
    ctx.arc(0, 0, 15.5, 0, Math.PI * 2);
    ctx.fill();
    // Frosting
    if (rainbow) {
      const grad = ctx.createConicGradient(t * 2, 0, 0);
      grad.addColorStop(0, '#FF4D6D');
      grad.addColorStop(0.25, '#FFD166');
      grad.addColorStop(0.5, '#06D6A0');
      grad.addColorStop(0.75, '#4CC9F0');
      grad.addColorStop(1, '#FF4D6D');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = '#F472B6';
    }
    ctx.beginPath();
    ctx.arc(0, -1, 13.5, 0, Math.PI * 2);
    ctx.fill();
    // Donut hole
    ctx.fillStyle = 'rgba(15, 23, 42, 0.25)';
    ctx.beginPath();
    ctx.arc(0, 0, 5.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(0, 0, 4.1, 0, Math.PI * 2);
    ctx.fill();
    // Sprinkles
    const spr = ['#FEF08A', '#38BDF8', '#FFFFFF', '#A78BFA', '#4ADE80'];
    for (let i = 0; i < 6; i += 1) {
      const a = i * 1.04;
      ctx.fillStyle = spr[i % spr.length];
      ctx.save();
      ctx.translate(Math.cos(a) * 9, Math.sin(a) * 9 - 1);
      ctx.rotate(a + 0.5);
      ctx.fillRect(-2.4, -1, 4.8, 2);
      ctx.restore();
    }
  } else if (kind === 'lollipop') {
    // Stick
    ctx.fillStyle = '#F8FAFC';
    ctx.strokeStyle = '#CBD5E1';
    ctx.lineWidth = 1;
    ctx.fillRect(-2.2, 4, 4.4, 17);
    ctx.strokeRect(-2.2, 4, 4.4, 17);
    // Candy disc
    ctx.fillStyle = rainbow ? rainbowColor(t, 0) : '#EF4444';
    ctx.beginPath();
    ctx.arc(0, -4, 12.5, 0, Math.PI * 2);
    ctx.fill();
    // Spiral
    ctx.strokeStyle = rainbow ? '#FFFFFF' : '#FEE2E2';
    ctx.lineWidth = 3;
    ctx.beginPath();
    for (let s = 0; s < 16; s += 1) {
      const ang = s * 0.68 + (rainbow ? t * 4 : 0);
      const rad = s * 0.68;
      const sx = Math.cos(ang) * rad;
      const sy = -4 + Math.sin(ang) * rad;
      if (s === 0) ctx.moveTo(sx, sy);
      else ctx.lineTo(sx, sy);
    }
    ctx.stroke();
    // Gloss
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    ctx.beginPath();
    ctx.ellipse(-4, -9, 3.5, 2, -0.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'gumdrop') {
    // Gumdrop dome
    if (rainbow) {
      const grad = ctx.createLinearGradient(-12, 10, 12, -14);
      grad.addColorStop(0, '#EC4899');
      grad.addColorStop(0.35, '#FACC15');
      grad.addColorStop(0.7, '#34D399');
      grad.addColorStop(1, '#38BDF8');
      ctx.fillStyle = grad;
    } else {
      const grad = ctx.createLinearGradient(0, -14, 0, 12);
      grad.addColorStop(0, '#34D399');
      grad.addColorStop(1, '#059669');
      ctx.fillStyle = grad;
    }
    ctx.beginPath();
    ctx.moveTo(-12, 10);
    ctx.quadraticCurveTo(-13, -12, 0, -14);
    ctx.quadraticCurveTo(13, -12, 12, 10);
    ctx.quadraticCurveTo(0, 14, -12, 10);
    ctx.closePath();
    ctx.fill();
    // Sugar dots
    ctx.fillStyle = 'rgba(255,255,255,0.85)';
    ctx.beginPath();
    ctx.arc(-5, -4, 1.5, 0, Math.PI * 2);
    ctx.arc(4, -5, 1.4, 0, Math.PI * 2);
    ctx.arc(-1, 3, 1.5, 0, Math.PI * 2);
    ctx.arc(6, 4, 1.3, 0, Math.PI * 2);
    ctx.arc(-6, 5, 1.2, 0, Math.PI * 2);
    ctx.fill();
  } else {
    // Minhoquinha de gelatina (gummy worm!)
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    const segs = 5;
    for (let i = 0; i < segs; i += 1) {
      const px = -12 + i * 6;
      const py = Math.sin(t * 5 + i * 1.15) * 4.5;
      const nx = -12 + (i + 1) * 6;
      const ny = Math.sin(t * 5 + (i + 1) * 1.15) * 4.5;
      ctx.strokeStyle = rainbow
        ? rainbowColor(t, i * 65)
        : i < 2
          ? '#FB7185'
          : '#FACC15';
      ctx.lineWidth = 9;
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(nx, ny);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(px, py - 2);
      ctx.lineTo(nx, ny - 2);
      ctx.stroke();
    }
    // Cute tiny eye
    ctx.fillStyle = '#1E293B';
    ctx.beginPath();
    ctx.arc(13, Math.sin(t * 5 + 5.7) * 4.5 - 1, 1.6, 0, Math.PI * 2);
    ctx.fill();
  }

  // Tiny power-up emblem badge underneath rainbow candies
  if (rainbow && powerUp) {
    ctx.rotate(-Math.sin(t * 2.2) * 0.12);
    const badgeColor = powerUp === 'shield' ? '#0284C7' : powerUp === 'superJump' ? '#DB2777' : '#D97706';
    ctx.fillStyle = badgeColor;
    ctx.beginPath();
    ctx.arc(11, -12, 7.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1.5;
    ctx.stroke();
    ctx.fillStyle = '#FFFFFF';
    ctx.font = '700 8px "Fredoka", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    const sym = powerUp === 'shield' ? 'B' : powerUp === 'superJump' ? '↑' : '»';
    ctx.fillText(sym, 11, -11.5);
  }

  ctx.restore();
}

function drawHazard(
  ctx: CanvasRenderingContext2D,
  h: RenderHazard,
  sy: number,
  time: number
): void {
  ctx.save();
  ctx.translate(h.x, sy);

  if (h.kind === 'stormCloud') {
    // Dark storm cloud with crackling lightning bolt
    const jitter = h.telegraph > 0 ? Math.sin(time * 42) * 2 : 0;
    ctx.translate(jitter, 0);
    ctx.fillStyle = '#334155';
    ctx.beginPath();
    ctx.arc(-14, 2, 14, 0, Math.PI * 2);
    ctx.arc(0, -6, 17, 0, Math.PI * 2);
    ctx.arc(15, 2, 13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(0, -8, 13, 0, Math.PI * 2);
    ctx.fill();
    // Grumpy eyes
    ctx.fillStyle = '#FEF08A';
    ctx.beginPath();
    ctx.arc(-6, -2, 2.5, 0, Math.PI * 2);
    ctx.arc(6, -2, 2.5, 0, Math.PI * 2);
    ctx.fill();
    // Lightning bolt flash
    if (Math.sin(time * 9 + h.phase) > 0.25) {
      ctx.fillStyle = '#FACC15';
      ctx.beginPath();
      ctx.moveTo(2, 10);
      ctx.lineTo(-5, 21);
      ctx.lineTo(1, 21);
      ctx.lineTo(-3, 32);
      ctx.lineTo(7, 17);
      ctx.lineTo(1, 17);
      ctx.closePath();
      ctx.fill();
    }
  } else if (h.kind === 'grumpyBird') {
    ctx.scale(h.dir >= 0 ? 1 : -1, 1);
    const flap = Math.sin(time * 16 + h.phase) * 8;
    // Wing
    ctx.fillStyle = '#7F1D1D';
    ctx.beginPath();
    ctx.ellipse(-2, -6 + flap * 0.4, 12, 7, -0.35, 0, Math.PI * 2);
    ctx.fill();
    // Body
    ctx.fillStyle = '#991B1B';
    ctx.beginPath();
    ctx.ellipse(0, 0, 17, 13, 0, 0, Math.PI * 2);
    ctx.fill();
    // Angry eye
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(7, -3, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(8.5, -3, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(2, -9);
    ctx.lineTo(13, -6);
    ctx.stroke();
    // Sharp beak
    ctx.fillStyle = '#F59E0B';
    ctx.beginPath();
    ctx.moveTo(15, -2);
    ctx.lineTo(25, 2);
    ctx.lineTo(15, 6);
    ctx.closePath();
    ctx.fill();
  } else {
    // Meteoroid with glowing fire tail
    const dir = h.dir >= 0 ? 1 : -1;
    ctx.scale(dir, 1);
    const fireGrad = ctx.createLinearGradient(-44, 0, -6, 0);
    fireGrad.addColorStop(0, 'rgba(249, 115, 22, 0)');
    fireGrad.addColorStop(0.5, 'rgba(249, 115, 22, 0.75)');
    fireGrad.addColorStop(1, '#FDE047');
    ctx.fillStyle = fireGrad;
    ctx.beginPath();
    ctx.moveTo(-46, Math.sin(time * 24) * 3);
    ctx.lineTo(-4, -14);
    ctx.lineTo(-4, 14);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#57534E';
    ctx.strokeStyle = '#F97316';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(0, 0, h.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#292524';
    ctx.beginPath();
    ctx.arc(-5, -4, 4, 0, Math.PI * 2);
    ctx.arc(5, 4, 5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function drawStarPath(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  spikes: number,
  outerR: number,
  innerR: number
): void {
  let rot = (Math.PI / 2) * 3;
  const step = Math.PI / spikes;
  ctx.beginPath();
  ctx.moveTo(cx, cy - outerR);
  for (let i = 0; i < spikes; i += 1) {
    ctx.lineTo(cx + Math.cos(rot) * outerR, cy + Math.sin(rot) * outerR);
    rot += step;
    ctx.lineTo(cx + Math.cos(rot) * innerR, cy + Math.sin(rot) * innerR);
    rot += step;
  }
  ctx.closePath();
}

function getBirdSkin(id: string): BirdSkin {
  return BIRD_SKINS.find((s) => s.id === id) || BIRD_SKINS[0];
}

function getOutfitItem(id: string): OutfitItem {
  return OUTFIT_ITEMS.find((o) => o.id === id) || OUTFIT_ITEMS[0];
}

function drawBirdEntity(
  ctx: CanvasRenderingContext2D,
  bird: RenderBird,
  sy: number,
  time: number,
  graphics: GraphicsQuality
): void {
  ctx.save();
  ctx.translate(bird.x, sy);

  // Speed aura behind bird
  if (bird.superSpeed > 0) {
    const aura = ctx.createRadialGradient(0, 6, 8, 0, 12, 46);
    aura.addColorStop(0, 'rgba(250, 204, 21, 0.8)');
    aura.addColorStop(0.55, 'rgba(249, 115, 22, 0.45)');
    aura.addColorStop(1, 'rgba(249, 115, 22, 0)');
    ctx.fillStyle = aura;
    ctx.beginPath();
    ctx.ellipse(0, 10, 34, 48, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  const tilt = Math.max(-0.28, Math.min(0.28, bird.vx * 0.00055));
  ctx.rotate(tilt);
  ctx.scale(bird.squashX * bird.facing, bird.squashY);

  drawBirdSprite(ctx, {
    skinId: bird.skinId,
    outfitId: bird.outfitId,
    time,
    wingAngle: Math.sin(bird.wingPhase) * 0.52,
    tired: bird.energy < 28,
    blink: bird.blinkTimer > 0 && bird.blinkTimer < 0.14,
    scale: 1,
  });

  ctx.restore();

  // Hit flash tint
  if (bird.hitFlash > 0) {
    ctx.save();
    ctx.translate(bird.x, sy);
    ctx.globalAlpha = bird.hitFlash * 0.65;
    ctx.fillStyle = '#FCA5A5';
    ctx.beginPath();
    ctx.arc(0, 0, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Barrier / Shield bubble!
  if (bird.shield > 0) {
    ctx.save();
    ctx.translate(bird.x, sy);
    const pulse = 1 + Math.sin(time * 7) * 0.04;
    const blinkLow = bird.shield < 2.2 ? Math.sin(time * 22) * 0.25 + 0.7 : 1;
    ctx.globalAlpha = blinkLow;
    if (graphics !== 'low') {
      const grad = ctx.createRadialGradient(-8, -10, 4, 0, 0, 38 * pulse);
      grad.addColorStop(0, 'rgba(255, 255, 255, 0.35)');
      grad.addColorStop(0.7, 'rgba(56, 189, 248, 0.22)');
      grad.addColorStop(1, 'rgba(14, 165, 233, 0.62)');
      ctx.fillStyle = grad;
    } else {
      ctx.fillStyle = 'rgba(56, 189, 248, 0.2)';
    }
    ctx.strokeStyle = '#7DD3FC';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(0, 0, 36 * pulse, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Specular bubble glint
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.75)';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, 0, 29 * pulse, Math.PI * 1.12, Math.PI * 1.48);
    ctx.stroke();

    // Orbiting barrier sparkles
    if (graphics !== 'low') {
      for (let i = 0; i < 3; i += 1) {
        const ang = time * 3.1 + (i * Math.PI * 2) / 3;
        ctx.fillStyle = '#E0F2FE';
        drawStarPath(ctx, Math.cos(ang) * 37 * pulse, Math.sin(ang) * 37 * pulse, 4, 4.5, 1.8);
        ctx.fill();
      }
    }
    ctx.restore();
  }
}

function drawLinkedRope(
  ctx: CanvasRenderingContext2D,
  x1: number,
  y1: number,
  x2: number,
  y2: number,
  tension: number,
  time: number
): void {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const clampedT = Math.max(0, Math.min(1, tension));
  const slack = Math.max(0, (1 - clampedT) * Math.min(44, 18 + (160 - dist) * 0.25));
  const midX = (x1 + x2) * 0.5;
  const midY = (y1 + y2) * 0.5 + slack + Math.sin(time * 6) * (1 - clampedT) * 2.5;

  ctx.save();
  ctx.lineCap = 'round';

  // Soft outer glow when stretched taut!
  if (clampedT > 0.35) {
    ctx.strokeStyle = `rgba(251, 113, 133, ${(clampedT - 0.35) * 0.7})`;
    ctx.lineWidth = 10;
    ctx.beginPath();
    ctx.moveTo(x1, y1);
    ctx.quadraticCurveTo(midX, midY, x2, y2);
    ctx.stroke();
  }

  // Dark rope contour for contrast on both sunny blue sky and deep space
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
  ctx.lineWidth = 7.5;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  // Main braided golden-coral cord
  ctx.strokeStyle = lerpColor('#FDE68A', '#FB7185', clampedT);
  ctx.lineWidth = 4.6;
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();

  // Dashed braided twist highlight
  ctx.strokeStyle = clampedT > 0.65 ? '#FFFBEB' : '#D97706';
  ctx.lineWidth = 2.6;
  ctx.setLineDash([7, 7]);
  ctx.beginPath();
  ctx.moveTo(x1, y1);
  ctx.quadraticCurveTo(midX, midY, x2, y2);
  ctx.stroke();
  ctx.setLineDash([]);

  // Little rope knots at each bird anchor
  for (const [kx, ky] of [
    [x1, y1],
    [x2, y2],
  ]) {
    ctx.fillStyle = '#F59E0B';
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.7)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(kx, ky, 4.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

function drawPlayerTag(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  label: string,
  isLocal: boolean
): void {
  ctx.save();
  ctx.font = '700 11px "Fredoka", sans-serif';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = isLocal ? '#FACC15' : '#38BDF8';
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.85)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(x - 15, y - 9, 30, 18, 9);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#0F172A';
  ctx.fillText(label, x, y + 0.5);
  ctx.restore();
}

export interface BirdSpriteOptions {
  skinId: string;
  outfitId: string;
  time: number;
  wingAngle: number;
  tired?: boolean;
  blink?: boolean;
  scale?: number;
  divingGoggles?: boolean;
  gogglesOffset?: number; // 0 = on face, 1 = lifted up/off screen
  snorkelOffset?: number; // 0 = on mouth, 1 = slid off
  hitFlash?: number;
}

export function drawBirdSprite(ctx: CanvasRenderingContext2D, opts: BirdSpriteOptions): void {
  const skin = getBirdSkin(opts.skinId);
  const outfit = getOutfitItem(opts.outfitId);
  const oStyle = outfit.style || outfit.id;
  const c1 = outfit.accent;
  const c2 = outfit.accent2 || '#FEF08A';
  const time = opts.time;
  const s = opts.scale ?? 1;

  const bodyColor = skin.rainbow ? rainbowColor(time, 0) : skin.body;
  const wingColor = skin.rainbow ? rainbowColor(time, 110) : skin.wing;
  const crestColor = skin.rainbow ? rainbowColor(time, 200) : skin.crest;

  ctx.save();
  ctx.scale(s, s);

  // Back outfit: Angel / Fairy Wings
  if (oStyle === 'wings') {
    ctx.save();
    const flutter = Math.sin(time * 12) * 0.14;
    ctx.rotate(flutter);
    ctx.fillStyle = c1;
    ctx.strokeStyle = 'rgba(255,255,255,0.65)';
    ctx.lineWidth = 1.6;
    // Upper wing plume
    ctx.beginPath();
    ctx.moveTo(-6, -2);
    ctx.quadraticCurveTo(-24, -22, -38, -10);
    ctx.quadraticCurveTo(-34, 4, -14, 6);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Lower wing shimmer
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.moveTo(-9, 1);
    ctx.quadraticCurveTo(-24, -8, -32, 3);
    ctx.quadraticCurveTo(-25, 13, -10, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  // Back outfit: Hero Cape
  if (oStyle === 'cape') {
    ctx.save();
    const wave = Math.sin(time * 9) * 5;
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(-6, -4);
    ctx.quadraticCurveTo(-30, 8 + wave * 0.4, -34, 24 + wave);
    ctx.lineTo(-14, 20 + wave * 0.6);
    ctx.lineTo(-4, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(-4, 1, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Tail feathers
  ctx.fillStyle = wingColor;
  ctx.beginPath();
  ctx.ellipse(-20, 4, 10, 5.5, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.beginPath();
  ctx.ellipse(-18, 9, 8.5, 4.5, -0.05, 0, Math.PI * 2);
  ctx.fill();

  // Little feet
  ctx.strokeStyle = skin.beak;
  ctx.lineWidth = 3.2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-4, 16);
  ctx.lineTo(-6, 23);
  ctx.moveTo(-6, 23);
  ctx.lineTo(-2, 23);
  ctx.moveTo(6, 16);
  ctx.lineTo(8, 23);
  ctx.moveTo(8, 23);
  ctx.lineTo(12, 23);
  ctx.stroke();

  // Crest tuft on head (hidden under full helmet/hats)
  if (oStyle !== 'helmet' && oStyle !== 'cap' && oStyle !== 'sunhat' && oStyle !== 'wizard') {
    ctx.fillStyle = crestColor;
    ctx.beginPath();
    ctx.ellipse(-2, -21, 5.5, 9, -0.25, 0, Math.PI * 2);
    ctx.ellipse(5, -19, 4.5, 7, 0.35, 0, Math.PI * 2);
    ctx.fill();
  }

  // Round plump body
  ctx.fillStyle = bodyColor;
  ctx.beginPath();
  ctx.ellipse(0, 0, 21, 18.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Subtle dark contour for pop on both sunny sky and deep space
  ctx.strokeStyle = 'rgba(15, 23, 42, 0.24)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Soft belly patch
  ctx.fillStyle = skin.belly;
  ctx.beginPath();
  ctx.ellipse(4, 6, 13, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Skin body patterns: scales (escamas), spots, stripes, stars
  const pattern = skin.pattern ?? (opts.skinId === 'sky' ? 'scales' : 'none');
  if (pattern !== 'none') {
    const pColor = skin.scaleColor || '#FACC15';
    ctx.save();
    ctx.beginPath();
    ctx.ellipse(0, 0, 20.2, 17.7, 0, 0, Math.PI * 2);
    ctx.clip();

    if (pattern === 'scales') {
      const isDefaultUnicorn = opts.skinId === 'sky';
      const rows = [
        { y: -11, xs: [-12, -4, 4] },
        { y: -5, xs: [-16, -8, 0, 8] },
        { y: 1, xs: [-13, -5, 3, 11] },
        { y: 7, xs: [-16, -8, 0, 8] },
        { y: 13, xs: [-11, -3, 5] },
      ];
      for (const row of rows) {
        for (const sx of row.xs) {
          ctx.fillStyle = isDefaultUnicorn ? '#FACC15' : pColor;
          ctx.beginPath();
          ctx.arc(sx, row.y, 4.3, 0, Math.PI, false);
          ctx.closePath();
          ctx.fill();
          ctx.strokeStyle = isDefaultUnicorn ? '#CA8A04' : 'rgba(15, 23, 42, 0.32)';
          ctx.lineWidth = 1.05;
          ctx.beginPath();
          ctx.arc(sx, row.y, 4.3, 0.08 * Math.PI, 0.92 * Math.PI, false);
          ctx.stroke();
          ctx.fillStyle = isDefaultUnicorn ? '#FEF08A' : 'rgba(255, 255, 255, 0.6)';
          ctx.beginPath();
          ctx.arc(sx - 0.8, row.y + 1.4, 1.0, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (pattern === 'spots') {
      ctx.fillStyle = pColor;
      ctx.globalAlpha = 0.88;
      const dots = [
        [-11, -8, 3.3],
        [-2, -11, 2.7],
        [5, -8, 2.4],
        [-14, 1, 3.0],
        [-6, 1, 2.3],
        [-10, 9, 2.8],
        [0, 11, 2.5],
        [10, 9, 2.2],
      ];
      for (const [dx, dy, r] of dots) {
        ctx.beginPath();
        ctx.arc(dx, dy, r, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pattern === 'stripes') {
      ctx.fillStyle = pColor;
      ctx.globalAlpha = 0.78;
      ctx.rotate(-0.42);
      for (let sy = -22; sy <= 22; sy += 8) {
        ctx.fillRect(-26, sy, 52, 3.4);
      }
    } else if (pattern === 'stars') {
      ctx.fillStyle = pColor;
      ctx.globalAlpha = 0.92;
      const pts = [
        [-10, -8, 4.0],
        [1, -12, 3.2],
        [-13, 3, 3.4],
        [-3, 6, 2.9],
        [7, 10, 3.1],
      ];
      for (const [px, py, r] of pts) {
        drawStarPath(ctx, px, py, 5, r, r * 0.45);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Scarf (neck outfit)
  if (oStyle === 'scarf') {
    const wave = Math.sin(time * 10) * 3.5;
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.roundRect(-14, 5, 28, 7, 3.5);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-10, 10);
    ctx.lineTo(-26, 18 + wave);
    ctx.lineTo(-22, 23 + wave);
    ctx.lineTo(-5, 12);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.fillRect(-10, 6.5, 4, 4);
    ctx.fillRect(-19, 15.5 + wave * 0.6, 3.5, 3.5);
  }

  // Bowtie (neck outfit)
  if (oStyle === 'bowtie') {
    ctx.save();
    ctx.translate(9, 10);
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(-8, -5);
    ctx.lineTo(-8, 5);
    ctx.closePath();
    ctx.moveTo(0, 0);
    ctx.lineTo(8, -5);
    ctx.lineTo(8, 5);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(0, 0, 2.8, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Flapping front wing
  ctx.save();
  ctx.translate(-5, 2);
  ctx.rotate(opts.wingAngle);
  ctx.fillStyle = wingColor;
  ctx.beginPath();
  ctx.ellipse(-6, 4, 12.5, 7.5, -0.25, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,0.28)';
  ctx.lineWidth = 1.6;
  ctx.stroke();
  ctx.restore();

  // Magical Unicorn Horn (chifre de unicórnio) on forehead!
  ctx.save();
  ctx.translate(10, -14);
  ctx.rotate(0.42);
  const hornGrad = ctx.createLinearGradient(-4, 0, 4, -22);
  hornGrad.addColorStop(0, '#FEF08A');
  hornGrad.addColorStop(0.5, '#FACC15');
  hornGrad.addColorStop(1, '#FDE047');
  ctx.fillStyle = hornGrad;
  ctx.strokeStyle = '#92400E';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(-4.8, 2);
  ctx.lineTo(0, -23);
  ctx.lineTo(4.8, 2);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  // Spiral stripes across the unicorn horn
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-3.4, -3.5);
  ctx.lineTo(3.4, -5.5);
  ctx.moveTo(-2.4, -9.5);
  ctx.lineTo(2.4, -11.5);
  ctx.moveTo(-1.4, -15.2);
  ctx.lineTo(1.4, -17);
  ctx.stroke();
  // Tiny magical sparkle at horn tip
  const tipGlow = 0.72 + Math.sin(time * 7) * 0.28;
  ctx.fillStyle = `rgba(255, 255, 255, ${tipGlow})`;
  ctx.beginPath();
  ctx.arc(0, -23.5, 2.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Beak
  ctx.fillStyle = skin.beak;
  ctx.beginPath();
  ctx.moveTo(15, -3);
  ctx.lineTo(27, 1.5);
  ctx.lineTo(15, 6.5);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.35)';
  ctx.beginPath();
  ctx.moveTo(16, -1.5);
  ctx.lineTo(24, 1);
  ctx.lineTo(16, 1.5);
  ctx.closePath();
  ctx.fill();

  // Rosy cheek
  ctx.fillStyle = skin.cheek;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  ctx.ellipse(10, 4, 4.2, 2.6, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;

  // Eye
  if (opts.blink) {
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(5, -5);
    ctx.lineTo(13, -5);
    ctx.stroke();
  } else {
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(9, -5.5, 6.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(10.8, -5.5, 3.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(11.9, -6.9, 1.35, 0, Math.PI * 2);
    ctx.fill();

    // Tired eyelid & sweat drop when energy is low
    if (opts.tired) {
      ctx.fillStyle = bodyColor;
      ctx.beginPath();
      ctx.rect(2, -12, 14, 6);
      ctx.fill();
      ctx.strokeStyle = 'rgba(15,23,42,0.4)';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(3, -6);
      ctx.lineTo(15, -6);
      ctx.stroke();

      // Little blue sweat drop bobbing beside head
      const dropY = -12 + ((time * 14) % 8);
      ctx.fillStyle = '#7DD3FC';
      ctx.beginPath();
      ctx.moveTo(-12, dropY - 5);
      ctx.quadraticCurveTo(-16, dropY, -12, dropY + 2);
      ctx.quadraticCurveTo(-8, dropY, -12, dropY - 5);
      ctx.fill();
    }
  }

  // Head / Eye / Full Outfits
  if (oStyle === 'aviator') {
    ctx.strokeStyle = c1;
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(-18, -7);
    ctx.lineTo(4, -7);
    ctx.stroke();
    ctx.fillStyle = '#0F172A';
    ctx.beginPath();
    ctx.arc(9, -5.5, 7.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(9, -5.5, 5.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.65)';
    ctx.beginPath();
    ctx.arc(7.2, -7.2, 2, 0, Math.PI * 2);
    ctx.fill();
  } else if (oStyle === 'cap') {
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.arc(0, -10, 15.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.roundRect(4, -12, 19, 4.5, 2.2);
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(4, -18, 3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillRect(-10, -13, 18, 2.2);
  } else if (oStyle === 'sunhat') {
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.ellipse(0, -13, 24, 5.5, -0.06, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(0, -14, 12.5, Math.PI, 0);
    ctx.fill();
    ctx.fillStyle = c2;
    ctx.fillRect(-12, -16, 24, 3.8);
  } else if (oStyle === 'crown') {
    ctx.fillStyle = c1;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.45)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(-11, -13);
    ctx.lineTo(-13, -27);
    ctx.lineTo(-4, -20);
    ctx.lineTo(0, -30);
    ctx.lineTo(5, -20);
    ctx.lineTo(13, -27);
    ctx.lineTo(11, -13);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = c2;
    ctx.beginPath();
    ctx.arc(0, -18, 2.6, 0, Math.PI * 2);
    ctx.fill();
  } else if (oStyle === 'tiara') {
    ctx.strokeStyle = c2;
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.arc(1, -12, 12, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
    ctx.fillStyle = c1;
    drawStarPath(ctx, 2, -25, 5, 7, 3.2);
    ctx.fill();
    ctx.strokeStyle = '#FFFFFF';
    ctx.lineWidth = 1;
    ctx.stroke();
  } else if (oStyle === 'wizard') {
    ctx.save();
    ctx.fillStyle = c1;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 1.4;
    // Brim
    ctx.beginPath();
    ctx.ellipse(-1, -13, 21, 5, -0.08, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Pointed wizard cone
    ctx.beginPath();
    ctx.moveTo(-13, -14);
    ctx.quadraticCurveTo(-8, -32, 3, -38);
    ctx.quadraticCurveTo(9, -24, 11, -14);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    // Band & sparkling star
    ctx.fillStyle = c2;
    ctx.fillRect(-11, -17.5, 21, 3.6);
    drawStarPath(ctx, -1, -26, 5, 4.5, 2.1);
    ctx.fill();
    ctx.restore();
  } else if (oStyle === 'ninja') {
    ctx.save();
    const wave = Math.sin(time * 12) * 3.5;
    // Trailing ribbons behind head
    ctx.fillStyle = c1;
    ctx.beginPath();
    ctx.moveTo(-15, -12);
    ctx.lineTo(-32, -16 + wave);
    ctx.lineTo(-29, -11 + wave);
    ctx.lineTo(-14, -9);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(-15, -10);
    ctx.lineTo(-28, -5 - wave * 0.6);
    ctx.lineTo(-25, -1 - wave * 0.6);
    ctx.lineTo(-14, -8);
    ctx.closePath();
    ctx.fill();
    // Headband wrap
    ctx.beginPath();
    ctx.roundRect(-17, -14, 33, 6.2, 3);
    ctx.fill();
    // Metallic forehead plate
    ctx.fillStyle = c2;
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.roundRect(1, -14.2, 12, 6.6, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  } else if (oStyle === 'helmet') {
    ctx.fillStyle = 'rgba(186, 230, 253, 0.25)';
    ctx.strokeStyle = c2;
    ctx.lineWidth = 3.2;
    ctx.beginPath();
    ctx.arc(2, -3, 25, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = 'rgba(255,255,255,0.6)';
    ctx.beginPath();
    ctx.ellipse(-9, -15, 7, 3.5, -0.65, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = c1;
    ctx.lineWidth = 4.2;
    ctx.beginPath();
    ctx.arc(0, 14, 15, 0.2, Math.PI - 0.2);
    ctx.stroke();
  }

  // 2D Diving goggles & snorkel for the underwater bonus stage!
  if (opts.divingGoggles) {
    const gOff = opts.gogglesOffset ?? 0;
    const sOff = opts.snorkelOffset ?? 0;

    // Snorkel tube (respirador)
    ctx.save();
    ctx.translate(sOff * 34, -sOff * 38);
    // Tube curve
    ctx.strokeStyle = '#FACC15';
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(19, 3);
    ctx.lineTo(14, 14);
    ctx.quadraticCurveTo(-4, 18, -10, 4);
    ctx.lineTo(-10, -24);
    ctx.stroke();
    // Bright orange snorkel tip
    ctx.strokeStyle = '#FB923C';
    ctx.lineWidth = 7.2;
    ctx.beginPath();
    ctx.moveTo(-10, -20);
    ctx.lineTo(-10, -28);
    ctx.stroke();
    // White mouthpiece
    ctx.fillStyle = '#E0F2FE';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.roundRect(14, -1, 8, 7, 3);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Diving goggles (óculos de mergulho)
    ctx.save();
    ctx.translate(0, -gOff * 42);
    // Dark strap wrapping behind head
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.moveTo(-20, -6);
    ctx.lineTo(2, -6);
    ctx.stroke();
    // Yellow/cyan rubber mask frame
    ctx.fillStyle = '#FACC15';
    ctx.strokeStyle = '#0F172A';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.roundRect(1, -15, 19, 17, 7);
    ctx.fill();
    ctx.stroke();
    // Clear cyan glass lens
    ctx.fillStyle = 'rgba(103, 232, 249, 0.72)';
    ctx.beginPath();
    ctx.roundRect(3.5, -12.5, 14, 12, 5);
    ctx.fill();
    // Crisp white specular glint
    ctx.fillStyle = 'rgba(255, 255, 255, 0.8)';
    ctx.beginPath();
    ctx.ellipse(7.5, -9, 3.2, 1.5, -0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  // Subtle red flash tint when hit by hazard or monster
  if (opts.hitFlash && opts.hitFlash > 0.1) {
    ctx.globalCompositeOperation = 'source-atop';
    ctx.fillStyle = `rgba(239, 68, 68, ${Math.min(0.65, opts.hitFlash * 0.65)})`;
    ctx.fillRect(-50, -50, 100, 100);
    ctx.globalCompositeOperation = 'source-over';
  }

  ctx.restore();
}
