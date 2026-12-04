import Phaser from 'phaser';

export type PixelPalette = Record<string, string>;

export const PIXEL_PALETTE: PixelPalette = {
  '.': '',
  k: '#101323',
  d: '#21162F',
  m: '#55306F',
  p: '#FF79B7',
  l: '#F49AC2',
  w: '#FFF4EB',
  v: '#8B5CF6',
  u: '#5125A8',
  g: '#E9C77B',
  o: '#B8863B',
  s: '#FFE0C8',
  a: '#E8B89A',
  h: '#3B1F4E',
  e: '#34D399',
  f: '#065F46',
  r: '#EF4444',
  c: '#60A5FA',
  b: '#1B1833',
  t: '#2C224A',
};

export function drawGridToContext(
  ctx: CanvasRenderingContext2D,
  grid: string[],
  ox = 0,
  oy = 0,
  palette: PixelPalette = PIXEL_PALETTE
) {
  for (let y = 0; y < grid.length; y++) {
    const row = grid[y];
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  }
}

// ============================================================================
// Integer-Snapped Hi-Bit Pixel Drawing Primitives
// ============================================================================

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(Math.round(x), Math.round(y), Math.max(1, Math.round(w)), Math.max(1, Math.round(h)));
}

function pxEllipse(ctx: CanvasRenderingContext2D, cx: number, cy: number, rx: number, ry: number, color: string) {
  ctx.fillStyle = color;
  const rxi = Math.max(1, Math.round(rx));
  const ryi = Math.max(1, Math.round(ry));
  const cxi = Math.round(cx);
  const cyi = Math.round(cy);
  for (let dy = -ryi; dy <= ryi; dy++) {
    for (let dx = -rxi; dx <= rxi; dx++) {
      if ((dx * dx) / (rxi * rxi) + (dy * dy) / (ryi * ryi) <= 1.05) {
        ctx.fillRect(cxi + dx, cyi + dy, 1, 1);
      }
    }
  }
}

function pxLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  thickness: number,
  color: string
) {
  ctx.fillStyle = color;
  const steps = Math.max(1, Math.ceil(Math.hypot(x1 - x0, y1 - y0)));
  const r = Math.max(1, Math.round(thickness));
  const off = Math.floor(r / 2);
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const x = Math.round(x0 + (x1 - x0) * t) - off;
    const y = Math.round(y0 + (y1 - y0) * t) - off;
    ctx.fillRect(x, y, r, r);
  }
}

/**
 * Adds a crisp 1px dark midnight pixel ink outline (#101323) around any painted region
 */
function applyRegionOutline(
  ctx: CanvasRenderingContext2D,
  rx: number,
  ry: number,
  rw: number,
  rh: number,
  or = 16,
  og = 19,
  ob = 35
) {
  const img = ctx.getImageData(rx, ry, rw, rh);
  const d = img.data;
  const solid = new Uint8Array(rw * rh);
  for (let i = 0; i < rw * rh; i++) {
    if (d[i * 4 + 3] >= 160) solid[i] = 1;
  }
  for (let y = 1; y < rh - 1; y++) {
    for (let x = 1; x < rw - 1; x++) {
      const p = y * rw + x;
      if (solid[p]) continue;
      if (solid[p - 1] || solid[p + 1] || solid[p - rw] || solid[p + rw]) {
        const idx = p * 4;
        d[idx] = or;
        d[idx + 1] = og;
        d[idx + 2] = ob;
        d[idx + 3] = 255;
      }
    }
  }
  ctx.putImageData(img, rx, ry);
}

function registerCanvasSheet(
  scene: Phaser.Scene,
  key: string,
  frameWidth: number,
  frameHeight: number,
  frameCount: number,
  drawFrame: (ctx: CanvasRenderingContext2D, ox: number, oy: number, index: number) => void
) {
  if (scene.textures.exists(key)) return;
  const totalWidth = frameWidth * frameCount;
  const canvasTex = scene.textures.createCanvas(key, totalWidth, frameHeight);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, totalWidth, frameHeight);
  for (let i = 0; i < frameCount; i++) {
    drawFrame(ctx, i * frameWidth, 0, i);
  }
  canvasTex.refresh();
  for (let i = 0; i < frameCount; i++) {
    canvasTex.add(i, 0, i * frameWidth, 0, frameWidth, frameHeight);
  }
}

function registerSingleTexture(
  scene: Phaser.Scene,
  key: string,
  width: number,
  height: number,
  drawFn: (ctx: CanvasRenderingContext2D) => void
) {
  if (scene.textures.exists(key)) return;
  const canvasTex = scene.textures.createCanvas(key, width, height);
  if (!canvasTex) return;
  const ctx = canvasTex.getContext();
  ctx.clearRect(0, 0, width, height);
  drawFn(ctx);
  canvasTex.refresh();
}

// ============================================================================
// HI-BIT 72x72 HEROINE "RAYVEE" (11 frames: idle x4, run x4, jump, attack, dodge)
// ============================================================================

interface HeroineColors {
  hairDark: string;
  hairMid: string;
  hairLight: string;
  dressDark: string;
  dressMid: string;
  dressLight: string;
  bodiceDark: string;
  bodiceMid: string;
  gemCore: string;
  gemRim: string;
  eyeIris: string;
  ribbon: string;
}

const HEROINE_NORMAL_COLORS: HeroineColors = {
  hairDark: '#261438',
  hairMid: '#4B246C',
  hairLight: '#854AA3',
  dressDark: '#8F2961',
  dressMid: '#E05297',
  dressLight: '#FF8AC3',
  bodiceDark: '#261738',
  bodiceMid: '#55306F',
  gemCore: '#FFF4EB',
  gemRim: '#FF79B7',
  eyeIris: '#E05297',
  ribbon: '#FF79B7',
};

const HEROINE_ENRAGED_COLORS: HeroineColors = {
  hairDark: '#231347',
  hairMid: '#5B21B6',
  hairLight: '#C4B5FD',
  dressDark: '#31146E',
  dressMid: '#6D28D9',
  dressLight: '#A78BFA',
  bodiceDark: '#170E2E',
  bodiceMid: '#4C1D95',
  gemCore: '#FFF4EB',
  gemRim: '#A855F7',
  eyeIris: '#A855F7',
  ribbon: '#C084FC',
};

function drawHeroineFrame(
  ctx: CanvasRenderingContext2D,
  ox: number,
  oy: number,
  frame: number,
  colors: HeroineColors
) {
  const isRun = frame >= 4 && frame <= 7;
  const isJump = frame === 8;
  const isAttack = frame === 9;
  const isDodge = frame === 10;

  const breath = frame === 1 || frame === 2 ? 1 : 0;
  const hairWave = frame % 2 === 0 ? -1 : 1;
  const bob = isJump ? -3 : isDodge ? 4 : isRun ? (frame % 2 === 0 ? -2 : 0) : breath;
  const leanX = isDodge ? 5 : isAttack ? 4 : isRun ? 2 : 0;

  const cx = ox + 35 + leanX;
  const footY = oy + 69;
  const headY = oy + 20 + bob;
  const torsoY = headY + 12;

  // 1. Flowing long back hair & wind-swept strands
  const flowStretch = isRun ? 10 : isDodge ? 14 : isJump ? 7 : 4;
  pxLine(ctx, cx - 5, headY - 2, cx - 10 - flowStretch, headY + 18 + hairWave, 9, colors.hairDark);
  pxLine(ctx, cx - 4, headY, cx - 8 - flowStretch, headY + 15 + hairWave, 7, colors.hairMid);
  pxLine(ctx, cx - 4, headY + 2, cx - 6 - Math.floor(flowStretch * 0.7), headY + 10, 3, colors.hairLight);

  // 2. Legs & tailored twilight thigh boots
  const leftSwing = isRun ? [-7, 0, 7, 1][frame - 4] : isJump ? -3 : isDodge ? -6 : -3;
  const rightSwing = isRun ? [7, 1, -7, 0][frame - 4] : isJump ? 4 : isDodge ? 5 : 3;
  const legTopY = torsoY + 16;
  const legEndY = isJump ? footY - 8 : footY - 1;

  // Back leg
  pxLine(ctx, cx + leftSwing * 0.4, legTopY, cx + leftSwing, legEndY, 4, '#D9A78C');
  pxLine(ctx, cx + leftSwing * 0.65, legTopY + 7, cx + leftSwing, legEndY, 5, '#1D142E');
  px(ctx, cx + leftSwing - 2, legTopY + 7, 5, 2, '#B8863B');
  px(ctx, cx + leftSwing - 2, legEndY - 2, 7, 3, '#1D142E');

  // Front leg
  pxLine(ctx, cx + rightSwing * 0.4, legTopY, cx + rightSwing, legEndY, 4, '#FFE0C8');
  pxLine(ctx, cx + rightSwing * 0.65, legTopY + 6, cx + rightSwing, legEndY, 5, '#2A1D42');
  px(ctx, cx + rightSwing - 2, legTopY + 6, 5, 2, '#E9C77B');
  px(ctx, cx + rightSwing - 2, legEndY - 2, 7, 3, '#2A1D42');

  // 3. Flared layered magical skirt + lace petticoat
  const flareW = isJump ? 15 : isRun ? 13 : 11;
  pxEllipse(ctx, cx - (isRun ? 2 : 0), torsoY + 16, flareW, 7, '#EAD8CC');
  pxEllipse(ctx, cx - (isRun ? 2 : 0), torsoY + 15, flareW - 1, 6, '#FFF4EB');
  // Upper overskirt pleats
  pxEllipse(ctx, cx - 1, torsoY + 12, flareW - 1, 6, colors.dressDark);
  pxEllipse(ctx, cx, torsoY + 11, flareW - 2, 5, colors.dressMid);
  // Specular highlights along skirt pleats
  pxLine(ctx, cx - 4, torsoY + 8, cx - 6, torsoY + 15, 2, colors.dressLight);
  pxLine(ctx, cx + 2, torsoY + 8, cx + 4, torsoY + 15, 2, colors.dressLight);
  // Gold waist sash & side hip ribbon tails
  px(ctx, cx - 6, torsoY + 7, 12, 2, '#E9C77B');
  pxLine(ctx, cx - 5, torsoY + 9, cx - 9 - (isRun ? 4 : 0), torsoY + 17 + hairWave, 2, colors.ribbon);

  // 4. Sculpted bodice, neck & puff collar
  px(ctx, cx - 2, headY + 8, 4, 5, '#E8B89A');
  px(ctx, cx - 6, torsoY - 1, 12, 9, colors.bodiceDark);
  px(ctx, cx - 5, torsoY, 10, 7, colors.bodiceMid);
  px(ctx, cx - 3, torsoY + 1, 6, 5, colors.dressMid);
  // Collar crest & gold brooch
  px(ctx, cx - 5, torsoY, 10, 2, '#FFF4EB');
  px(ctx, cx, torsoY + 2, 3, 3, '#E9C77B');

  // 5. Anime head, warm skin shading, large eyes & sculpted hair bangs
  pxEllipse(ctx, cx, headY, 8, 8, '#E8B89A');
  pxEllipse(ctx, cx + 1, headY - 1, 7, 7, '#FFE0C8');
  // Delicate rose blush pixel
  px(ctx, cx + 3, headY + 3, 2, 1, '#F49AC2');

  // Large expressive right-facing anime eyes
  // Far eye (edge near cx+5)
  px(ctx, cx + 5, headY - 1, 2, 4, '#101323');
  px(ctx, cx + 5, headY, 2, 3, '#FFF4EB');
  px(ctx, cx + 6, headY, 1, 3, colors.eyeIris);
  px(ctx, cx + 5, headY, 1, 1, '#FFF4EB');
  // Near eye (cx+1)
  px(ctx, cx, headY - 1, 4, 4, '#101323');
  px(ctx, cx, headY, 3, 3, '#FFF4EB');
  px(ctx, cx + 1, headY, 2, 3, colors.eyeIris);
  px(ctx, cx + 1, headY, 1, 1, '#FFF4EB');

  // Crown hair, curved forehead bangs & side face-framing lock
  pxEllipse(ctx, cx - 1, headY - 5, 9, 5, colors.hairDark);
  pxEllipse(ctx, cx, headY - 6, 8, 4, colors.hairMid);
  px(ctx, cx - 4, headY - 8, 8, 2, colors.hairLight);
  // Sweeping bangs tips
  pxLine(ctx, cx + 2, headY - 4, cx + 6, headY - 1, 2, colors.hairMid);
  pxLine(ctx, cx - 3, headY - 3, cx - 5, headY + 9, 3, colors.hairMid);
  pxLine(ctx, cx - 3, headY - 2, cx - 4, headY + 7, 1, colors.hairLight);
  // Signature ribbon bow near back crown
  px(ctx, cx - 8, headY - 5, 4, 3, colors.ribbon);
  px(ctx, cx - 7, headY - 4, 2, 1, '#E9C77B');

  // 6. Staff-holding front arm & Ornate Winged Crystal Staff
  const staffBaseX = isAttack ? cx + 6 : isDodge ? cx - 6 : cx + 8;
  const staffBaseY = torsoY + (isAttack ? 4 : 7);
  const staffTipX = isAttack ? cx + 31 : isRun ? cx + 17 : cx + 15;
  const staffTipY = isAttack ? torsoY - 1 : headY - 9;

  // Front arm skin + sleeve cuff
  pxLine(ctx, cx + 2, torsoY + 1, staffBaseX, staffBaseY, 3, '#FFE0C8');
  pxEllipse(ctx, cx + 2, torsoY + 1, 3, 2, colors.ribbon);

  // Golden staff shaft
  pxLine(ctx, staffTipX, staffTipY, staffBaseX - (isAttack ? 18 : 5), staffBaseY + (isAttack ? 3 : 14), 2, '#B8863B');
  pxLine(ctx, staffTipX, staffTipY, staffBaseX - (isAttack ? 18 : 5), staffBaseY + (isAttack ? 3 : 14), 1, '#E9C77B');

  // Finial wings + setting
  px(ctx, staffTipX - 4, staffTipY - 1, 8, 2, '#FFF4EB');
  px(ctx, staffTipX - 5, staffTipY - 2, 2, 2, '#FFF4EB');
  px(ctx, staffTipX + 3, staffTipY - 2, 2, 2, '#FFF4EB');
  pxEllipse(ctx, staffTipX, staffTipY - 2, 3, 3, colors.gemRim);

  // Crisp #101323 outer outline pass over body & staff
  applyRegionOutline(ctx, ox, oy, 72, 72);

  // Post-outline luminous crystal gem glint & enraged spark aura (no outline so light pops!)
  px(ctx, staffTipX - 1, staffTipY - 3, 2, 2, colors.gemCore);
  if (colors === HEROINE_ENRAGED_COLORS) {
    px(ctx, staffTipX - 4, staffTipY - 5, 1, 1, '#C084FC');
    px(ctx, staffTipX + 4, staffTipY - 4, 1, 1, '#FFF4EB');
  }
}

// ============================================================================
// HI-BIT 48x48 GREMLIN IMP (4 frames scurry, facing RIGHT)
// ============================================================================

function drawGremlinImpFrame(ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number) {
  const step = frame % 2 === 0 ? 0 : 1;
  const swing = [3, -1, -3, 1][frame];
  const cx = ox + 23;
  const footY = oy + 45;

  // Pointed swept goblin ears (far & near)
  pxLine(ctx, cx + 4, oy + 18, cx + 14, oy + 12, 3, '#065F46');
  pxLine(ctx, cx - 6, oy + 19, cx - 16, oy + 12, 4, '#10B981');
  pxLine(ctx, cx - 7, oy + 18, cx - 14, oy + 13, 2, '#34D399');

  // Scurrying legs
  pxLine(ctx, cx - 4, footY - 10, cx - 6 - swing, footY - 1, 4, '#065F46');
  pxLine(ctx, cx + 4, footY - 10, cx + 6 + swing, footY - 1, 4, '#10B981');

  // Tattered deep-plum hooded cloak torso
  pxEllipse(ctx, cx - 1, oy + 31 + step, 10, 9, '#21162F');
  pxEllipse(ctx, cx, oy + 30 + step, 8, 7, '#55306F');
  px(ctx, cx - 7, oy + 32 + step, 14, 2, '#B8863B');

  // Goblin head & cowl
  pxEllipse(ctx, cx + 1, oy + 20 + step, 8, 7, '#065F46');
  pxEllipse(ctx, cx + 2, oy + 19 + step, 7, 6, '#10B981');
  pxEllipse(ctx, cx - 1, oy + 16 + step, 8, 5, '#3B1F4E');

  // Snarling tooth & glowing crimson-amber eyes
  px(ctx, cx + 3, oy + 19 + step, 4, 2, '#EF4444');
  px(ctx, cx + 5, oy + 19 + step, 1, 1, '#FDE047');
  px(ctx, cx + 4, oy + 23 + step, 4, 1, '#FFF4EB');

  // Clawed arm extended menacingly forward
  pxLine(ctx, cx + 4, oy + 29 + step, cx + 12 + (step ? 2 : 0), oy + 31, 3, '#34D399');

  applyRegionOutline(ctx, ox, oy, 48, 48);
}

// ============================================================================
// HI-BIT 96x96 HATA MIRAGE BOSS (4 frames hovering sorcerer, facing RIGHT)
// ============================================================================

function drawHataBossFrame(ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number) {
  const hover = [0, -2, -3, -1][frame];
  const capeWave = [-3, 0, 3, 1][frame];
  const cx = ox + 45;
  const cy = oy + 46 + hover;

  // Flowing tattered royal-violet & shadow cloak hem strips
  pxLine(ctx, cx - 8, cy - 12, cx - 22 + capeWave, cy + 30, 12, '#1A112A');
  pxLine(ctx, cx - 6, cy - 10, cx - 16 + capeWave, cy + 32, 9, '#2D1A47');
  pxLine(ctx, cx + 2, cy - 10, cx + 14, cy + 28, 10, '#21162F');
  pxLine(ctx, cx - 14 + capeWave, cy + 26, cx - 20 + capeWave, cy + 36, 4, '#55306F');
  pxLine(ctx, cx - 4, cy + 24, cx - 6 + capeWave, cy + 37, 4, '#55306F');

  // Inner tunic, bronze shoulder plates & mystic gold stole
  pxEllipse(ctx, cx, cy + 5, 13, 16, '#3B1F4E');
  px(ctx, cx - 5, cy - 6, 10, 22, '#55306F');
  px(ctx, cx - 6, cy + 2, 12, 3, '#E9C77B');
  pxEllipse(ctx, cx - 9, cy - 11, 6, 4, '#B8863B');
  pxEllipse(ctx, cx + 9, cy - 11, 6, 4, '#E9C77B');

  // Tall horned gremlin silhouette & shadowy hood
  pxLine(ctx, cx - 5, cy - 22, cx - 12, cy - 35, 4, '#10B981');
  pxLine(ctx, cx + 5, cy - 22, cx + 14, cy - 34, 4, '#34D399');
  pxEllipse(ctx, cx, cy - 18, 13, 12, '#1B142C');
  pxEllipse(ctx, cx + 2, cy - 17, 10, 10, '#2E1E4A');
  // Shadowed emerald gremlin face + piercing glowing eyes
  pxEllipse(ctx, cx + 4, cy - 15, 7, 6, '#065F46');
  px(ctx, cx + 2, cy - 17, 4, 2, '#34D399');
  px(ctx, cx + 7, cy - 17, 3, 2, '#34D399');
  px(ctx, cx + 4, cy - 17, 1, 1, '#FFF4EB');
  px(ctx, cx + 8, cy - 17, 1, 1, '#FFF4EB');

  // Gnarled ancient wooden curse stave & hovering emerald orb
  pxLine(ctx, cx + 12, cy - 2, cx + 26, cy - 22, 3, '#6B4226');
  pxLine(ctx, cx + 22, cy + 28, cx + 12, cy - 2, 3, '#4A2C19');
  pxEllipse(ctx, cx + 29, cy - 26, 7, 7, '#065F46');
  pxEllipse(ctx, cx + 29, cy - 26, 5, 5, '#34D399');

  applyRegionOutline(ctx, ox, oy, 96, 96);

  // Additive core shimmer on emerald curse crystal
  pxEllipse(ctx, cx + 29, cy - 26, 3, 3, '#A7F3D0');
  px(ctx, cx + 28, cy - 27, 2, 2, '#FFF4EB');
}

// ============================================================================
// HI-BIT 96x96 BUNNY ENCHANTRESS BOSS (4 frames, facing RIGHT)
// ============================================================================

function drawBunnyBossFrame(ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number) {
  const hover = [0, -2, -3, -1][frame];
  const cloakWave = [-3, 0, 3, 1][frame];
  const cx = ox + 46;
  const cy = oy + 49 + hover;

  // Flowing magenta-crimson silk ribbon cape
  pxLine(ctx, cx - 8, cy - 10, cx - 26 + cloakWave, cy + 28, 10, '#831843');
  pxLine(ctx, cx - 5, cy - 8, cx - 18 + cloakWave, cy + 31, 8, '#BE185D');
  pxLine(ctx, cx - 12 + cloakWave, cy + 20, cx - 22 + cloakWave, cy + 34, 4, '#F472B6');

  // Sculpted gown & billowing silk skirt
  pxEllipse(ctx, cx - 1, cy + 16, 15, 16, '#500724');
  pxEllipse(ctx, cx, cy + 15, 13, 14, '#9D174D');
  pxEllipse(ctx, cx + 2, cy + 14, 9, 12, '#EC4899');
  pxLine(ctx, cx - 3, cy + 6, cx - 6, cy + 27, 2, '#FBCFE8');
  px(ctx, cx - 7, cy + 4, 14, 3, '#E9C77B');

  // Slim bodice & pale shoulders
  pxEllipse(ctx, cx, cy - 3, 8, 9, '#9D174D');
  px(ctx, cx - 4, cy - 8, 8, 6, '#EC4899');
  px(ctx, cx - 2, cy - 14, 4, 6, '#FFE0C8');

  // High tall bunny ears + silver-lilac flowing hair
  pxLine(ctx, cx - 6, cy - 14, cx - 16 + cloakWave, cy + 4, 7, '#6D28D9');
  pxLine(ctx, cx - 5, cy - 12, cx - 12 + cloakWave, cy + 2, 4, '#C4B5FD');
  pxLine(ctx, cx - 3, cy - 23, cx - 8, cy - 41, 5, '#4C1D95');
  pxLine(ctx, cx - 3, cy - 24, cx - 7, cy - 39, 3, '#F472B6');
  pxLine(ctx, cx + 3, cy - 23, cx + 8, cy - 42, 5, '#6D28D9');
  pxLine(ctx, cx + 3, cy - 24, cx + 7, cy - 40, 2, '#FBCFE8');

  // Face & alluring rose eyes
  pxEllipse(ctx, cx + 1, cy - 17, 8, 8, '#E8B89A');
  pxEllipse(ctx, cx + 2, cy - 18, 7, 7, '#FFE0C8');
  px(ctx, cx + 2, cy - 19, 3, 3, '#101323');
  px(ctx, cx + 3, cy - 18, 2, 2, '#EC4899');
  px(ctx, cx + 6, cy - 19, 2, 3, '#EC4899');
  pxEllipse(ctx, cx + 1, cy - 22, 8, 4, '#7C3AED');
  px(ctx, cx - 2, cy - 24, 7, 2, '#DDD6FE');

  // Enchantress crystal scepter held forward
  pxLine(ctx, cx + 5, cy - 4, cx + 24, cy - 18, 2, '#E9C77B');
  pxLine(ctx, cx + 14, cy + 20, cx + 24, cy - 18, 2, '#B8863B');
  pxEllipse(ctx, cx + 26, cy - 21, 7, 7, '#8B5CF6');
  pxEllipse(ctx, cx + 26, cy - 21, 5, 5, '#FF79B7');

  applyRegionOutline(ctx, ox, oy, 96, 96);

  pxEllipse(ctx, cx + 26, cy - 21, 2, 2, '#FFF4EB');
  px(ctx, cx + 31, cy - 27, 2, 2, '#F49AC2');
}

// ============================================================================
// HI-BIT 112x112 RISHI BOAR TITAN BOSS (4 frames, facing RIGHT)
// ============================================================================

function drawRishiBossFrame(ctx: CanvasRenderingContext2D, ox: number, oy: number, frame: number) {
  const breathe = frame === 1 || frame === 2 ? -2 : 0;
  const slamOffset = frame === 2 ? -4 : frame === 3 ? 2 : 0;
  const cx = ox + 48;
  const footY = oy + 105;

  // Heavy greaves & armored stance legs
  pxLine(ctx, cx - 14, footY - 22, cx - 18, footY - 2, 11, '#1C1917');
  pxLine(ctx, cx + 10, footY - 22, cx + 14, footY - 2, 11, '#292524');
  px(ctx, cx - 22, footY - 9, 14, 5, '#B8863B');
  px(ctx, cx + 8, footY - 9, 14, 5, '#E9C77B');

  // Massive armored black-boar torso & crimson waist sash
  pxEllipse(ctx, cx - 2, oy + 62 + breathe, 24, 24, '#1C1917');
  pxEllipse(ctx, cx, oy + 60 + breathe, 21, 20, '#292524');
  pxEllipse(ctx, cx + 4, oy + 58 + breathe, 15, 14, '#44403C');
  px(ctx, cx - 18, oy + 72 + breathe, 36, 5, '#991B1B');
  px(ctx, cx - 6, oy + 71 + breathe, 12, 7, '#E9C77B');

  // Forged spiked golden pauldrons
  pxEllipse(ctx, cx - 18, oy + 46 + breathe, 11, 8, '#B8863B');
  pxEllipse(ctx, cx - 16, oy + 44 + breathe, 9, 6, '#E9C77B');
  pxEllipse(ctx, cx + 12, oy + 46 + breathe, 11, 8, '#B8863B');
  pxEllipse(ctx, cx + 14, oy + 44 + breathe, 9, 6, '#E9C77B');

  // Menacing boar head, glowing crimson eye & huge curved ivory tusks
  pxEllipse(ctx, cx + 4, oy + 32 + breathe, 16, 14, '#1C1917');
  pxEllipse(ctx, cx + 6, oy + 31 + breathe, 14, 12, '#292524');
  px(ctx, cx + 12, oy + 26 + breathe, 6, 3, '#EF4444');
  px(ctx, cx + 15, oy + 26 + breathe, 2, 2, '#FDE047');
  // Broad snout & sweeping tusks
  pxEllipse(ctx, cx + 18, oy + 34 + breathe, 7, 5, '#44403C');
  pxLine(ctx, cx + 15, oy + 38 + breathe, cx + 28, oy + 24 + breathe, 4, '#D6D3D1');
  pxLine(ctx, cx + 16, oy + 37 + breathe, cx + 27, oy + 25 + breathe, 2, '#FFF4EB');
  // Crowned iron warband
  px(ctx, cx - 4, oy + 18 + breathe, 16, 4, '#E9C77B');

  // ENORMOUS COLOSSAL CARVED STONE LAW TABLET held forward
  const tx = cx + 22;
  const ty = oy + 28 + slamOffset;
  px(ctx, tx, ty, 28, 62, '#3F3F46');
  px(ctx, tx + 2, ty + 2, 24, 58, '#52525B');
  px(ctx, tx + 2, ty + 2, 24, 4, '#E9C77B');
  px(ctx, tx + 2, ty + 56, 24, 4, '#B8863B');
  // Glowing golden/crimson etched runes down the tablet face
  px(ctx, tx + 7, ty + 14, 14, 3, '#E9C77B');
  px(ctx, tx + 12, ty + 14, 4, 24, '#E9C77B');
  px(ctx, tx + 8, ty + 28, 12, 3, '#EF4444');
  px(ctx, tx + 6, ty + 42, 16, 3, '#E9C77B');

  // Heavy clawed hand gripping tablet edge
  pxEllipse(ctx, tx + 2, ty + 32, 6, 6, '#292524');

  applyRegionOutline(ctx, ox, oy, 112, 112);

  px(ctx, cx + 15, oy + 26 + breathe, 2, 2, '#FFF4EB');
}

// ============================================================================
// HI-BIT ENVIRONMENT TILES, ARCHITECTURE & PROPS (1:1 for 640x360)
// ============================================================================

function drawCobbleGroundTile(ctx: CanvasRenderingContext2D, variant: number) {
  // Deep subterranean earth background
  px(ctx, 0, 0, 32, 32, '#130F21');

  // Top shaded mossy forest turf cap (y = 0..7)
  px(ctx, 0, 0, 32, 1, '#101323');
  px(ctx, 0, 1, 32, 4, '#0D5E52');
  px(ctx, 0, 1, 32, 2, '#15806B');
  // Specular emerald grass tufts & creeping moss overhangs
  for (let x = 1; x < 31; x += 4) {
    const h = 3 + ((x * 7 + variant * 5) % 4);
    px(ctx, x, 1, 2, 2, '#34D399');
    px(ctx, x + 1, 4, 2, h - 2, '#065F46');
  }
  // Tiny twilight pink/gold blossoms on moss
  if (variant === 0) {
    px(ctx, 7, 2, 2, 2, '#FF79B7');
    px(ctx, 22, 1, 2, 2, '#E9C77B');
  } else {
    px(ctx, 14, 2, 2, 2, '#F49AC2');
    px(ctx, 27, 2, 2, 2, '#34D399');
  }

  // Carved purple-slate top curb pavers (y = 6..16)
  const bricksTop = [
    [0, 6, 15, 9],
    [16, 6, 15, 9],
  ];
  for (const [bx, by, bw, bh] of bricksTop) {
    px(ctx, bx, by, bw, bh, '#2E2244');
    px(ctx, bx + 1, by + 1, bw - 2, bh - 2, '#433262');
    px(ctx, bx + 1, by + 1, bw - 3, 2, '#6C5594');
    px(ctx, bx + 2, by + bh - 2, bw - 3, 1, '#201733');
  }

  // Lower staggered stonework row (y = 16..31)
  const bricksBot = [
    [0, 17, 9, 13],
    [10, 17, 13, 13],
    [24, 17, 8, 13],
  ];
  for (const [bx, by, bw, bh] of bricksBot) {
    px(ctx, bx, by, bw, bh, '#231836');
    px(ctx, bx + 1, by + 1, bw - 2, bh - 2, '#33244D');
    px(ctx, bx + 1, by + 1, bw - 3, 1, '#523E75');
    px(ctx, bx, by + bh, bw, 1, '#101323');
  }
}

function drawDeepMasonryTile(ctx: CanvasRenderingContext2D) {
  px(ctx, 0, 0, 32, 32, '#110D1C');
  const rows = [
    [
      [0, 1, 14, 14],
      [15, 1, 16, 14],
    ],
    [
      [0, 17, 8, 14],
      [9, 17, 14, 14],
      [24, 17, 8, 14],
    ],
  ];
  for (const row of rows) {
    for (const [bx, by, bw, bh] of row) {
      px(ctx, bx, by, bw, bh, '#1E152E');
      px(ctx, bx + 1, by + 1, bw - 2, bh - 2, '#2B1E42');
      px(ctx, bx + 1, by + 1, bw - 3, 1, '#3D2C5C');
    }
  }
}

function drawRuneBridgePlatform(ctx: CanvasRenderingContext2D) {
  // Base carved dark stone slab
  px(ctx, 0, 0, 32, 18, '#101323');
  px(ctx, 1, 1, 30, 16, '#2A1D42');
  px(ctx, 1, 3, 30, 11, '#463269');
  // Chiseled gold top filigree border
  px(ctx, 0, 0, 32, 3, '#B8863B');
  px(ctx, 1, 0, 30, 2, '#E9C77B');
  px(ctx, 2, 1, 10, 1, '#FFF4EB');
  // Carved recessed glowing amethyst rune motif
  px(ctx, 6, 6, 6, 5, '#21162F');
  px(ctx, 20, 6, 6, 5, '#21162F');
  px(ctx, 7, 7, 4, 3, '#8B5CF6');
  px(ctx, 21, 7, 4, 3, '#8B5CF6');
  px(ctx, 8, 8, 2, 1, '#C4B5FD');
  px(ctx, 22, 8, 2, 1, '#C4B5FD');
  // Overhanging hanging moss tendrils below platform
  px(ctx, 3, 17, 4, 4, '#065F46');
  px(ctx, 4, 17, 2, 6, '#10B981');
  px(ctx, 15, 17, 5, 5, '#065F46');
  px(ctx, 17, 19, 2, 5, '#34D399');
  px(ctx, 26, 17, 3, 4, '#065F46');
}

function drawSanctuaryShrine(ctx: CanvasRenderingContext2D, lit: boolean) {
  const cx = 32;
  // Two-tier carved plinth base (width 52 -> 42)
  px(ctx, 6, 84, 52, 11, '#261A3A');
  px(ctx, 8, 85, 48, 3, '#4B366E');
  px(ctx, 12, 76, 40, 8, '#30214A');
  px(ctx, 14, 77, 36, 2, '#5F468A');

  // Fluted temple column body & masonry seams
  px(ctx, 17, 24, 30, 52, '#2B1D42');
  px(ctx, 19, 25, 26, 50, '#3D2B5C');
  px(ctx, 20, 25, 5, 50, '#5A4185'); // left bevel highlight
  px(ctx, 39, 25, 6, 50, '#221636'); // right shadow flute
  px(ctx, 19, 44, 26, 1, '#1A1129');
  px(ctx, 19, 60, 26, 1, '#1A1129');

  // Carved Gothic gold arch pediment & roof finials
  pxEllipse(ctx, cx, 22, 22, 11, '#3B2859');
  pxEllipse(ctx, cx, 22, 19, 8, '#4F3675');
  px(ctx, 8, 22, 48, 4, '#B8863B');
  px(ctx, 10, 22, 44, 2, '#E9C77B');
  px(ctx, 26, 4, 12, 14, '#55306F');
  px(ctx, 28, 6, 8, 10, '#E9C77B');

  // Central carved sanctuary rune & crystal chamber
  pxEllipse(ctx, cx, 49, 7, 13, '#140E21');
  pxEllipse(ctx, cx, 49, 5, 10, lit ? '#8F2961' : '#2C1B45');
  // Floating diamond core
  const coreColor = lit ? '#FF79B7' : '#55306F';
  pxLine(ctx, cx, 41, cx, 57, 4, coreColor);
  px(ctx, cx - 3, 46, 6, 6, coreColor);
  if (lit) {
    px(ctx, cx - 1, 45, 3, 7, '#FFF4EB');
    px(ctx, cx - 4, 48, 8, 2, '#F49AC2');
  }

  // Hanging moss & ivy creeping down right column
  pxLine(ctx, 42, 25, 44, 52, 3, '#065F46');
  px(ctx, 41, 28, 3, 4, '#10B981');
  px(ctx, 43, 39, 2, 4, '#34D399');
  px(ctx, 10, 82, 6, 3, '#10B981');

  applyRegionOutline(ctx, 0, 0, 64, 96);

  if (lit) {
    px(ctx, cx - 1, 47, 2, 3, '#FFF4EB');
  }
}

function drawForestLantern(ctx: CanvasRenderingContext2D) {
  const cx = 14;
  // Stepped mossy plinth base & dark iron post
  px(ctx, cx - 6, 63, 12, 8, '#2E2244');
  px(ctx, cx - 5, 64, 10, 2, '#5F4B85');
  px(ctx, cx - 2, 22, 4, 42, '#1E182E');
  px(ctx, cx - 1, 22, 1, 41, '#4C3D6B');

  // Ornate curved iron S-scroll top bracket
  pxLine(ctx, cx, 22, cx + 6, 12, 2, '#2B2240');
  px(ctx, cx - 5, 18, 10, 2, '#B8863B');
  px(ctx, cx - 7, 16, 3, 3, '#B8863B');

  // Lantern spire roof
  pxEllipse(ctx, cx, 10, 8, 4, '#241B36');
  px(ctx, cx - 1, 3, 2, 5, '#E9C77B');

  // Beveled leaded-glass lantern chamber + luminous multi-tone flame
  px(ctx, cx - 6, 12, 12, 13, '#101323');
  px(ctx, cx - 5, 13, 10, 11, '#F59E0B');
  px(ctx, cx - 4, 14, 8, 9, '#FDE047');
  px(ctx, cx - 2, 15, 4, 6, '#FFF4EB');
  // Iron mullions framing the glass
  px(ctx, cx - 6, 12, 2, 13, '#2B2240');
  px(ctx, cx + 4, 12, 2, 13, '#2B2240');
  px(ctx, cx - 1, 13, 1, 11, '#101323');
  px(ctx, cx - 5, 25, 10, 3, '#B8863B');

  applyRegionOutline(ctx, 0, 0, 28, 72);
}

function drawForegroundFoliage(ctx: CanvasRenderingContext2D) {
  // Organic twilight foreground fern clusters along bottom edge
  const fronds = [
    [16, 62, 22, 18],
    [42, 64, 18, 14],
    [76, 60, 26, 22],
    [114, 64, 20, 16],
    [144, 62, 22, 18],
  ];
  for (const [fx, fy, rx, ry] of fronds) {
    pxEllipse(ctx, fx, fy, rx, ry, '#090B17');
    pxEllipse(ctx, fx - 4, fy - 4, Math.round(rx * 0.7), Math.round(ry * 0.7), '#131026');
  }
  // Curved arching leaf tips sticking into bottom silhouette
  pxLine(ctx, 20, 56, 36, 32, 3, '#090B17');
  pxLine(ctx, 74, 54, 62, 24, 3, '#090B17');
  pxLine(ctx, 82, 54, 98, 28, 3, '#131026');
  pxLine(ctx, 136, 56, 152, 34, 3, '#090B17');
}

function drawCrescentSlash(ctx: CanvasRenderingContext2D, mainColor: string, midColor: string) {
  // Tapered magic crescent sweep centered vertically facing right
  for (let deg = -72; deg <= 72; deg += 2) {
    const rad = (deg * Math.PI) / 180;
    const t = 1 - Math.abs(deg) / 76;
    const radius = 20;
    const cx = 14 + Math.cos(rad) * radius;
    const cy = 28 + Math.sin(rad) * radius;
    const thick = Math.max(1, Math.round(t * 7));
    pxEllipse(ctx, cx, cy, thick, thick, midColor);
    pxEllipse(ctx, cx + 1, cy, Math.max(1, thick - 2), Math.max(1, thick - 2), mainColor);
    pxEllipse(ctx, cx + 2, cy, Math.max(1, thick - 4), Math.max(1, thick - 4), '#FFF4EB');
  }
}

function drawLightBloom(ctx: CanvasRenderingContext2D) {
  const grad = ctx.createRadialGradient(64, 64, 2, 64, 64, 64);
  grad.addColorStop(0, 'rgba(255, 255, 255, 1)');
  grad.addColorStop(0.35, 'rgba(255, 255, 255, 0.45)');
  grad.addColorStop(1, 'rgba(255, 255, 255, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);
}

function drawGemItem(
  ctx: CanvasRenderingContext2D,
  kind: 'shard' | 'heart' | 'bolt-pink' | 'bolt-violet' | 'gremlin-orb' | 'enchanted-orb' | 'rishi-shard'
) {
  if (kind === 'shard') {
    // 4-point faceted star crystal jewel
    for (let dy = -7; dy <= 7; dy++) {
      const w = Math.max(1, Math.round(7 - Math.abs(dy)));
      px(ctx, 10 - Math.floor(w / 2), 10 + dy, w, 1, dy > 0 ? '#B8863B' : '#E9C77B');
    }
    px(ctx, 2, 9, 16, 2, '#E9C77B');
    px(ctx, 9, 2, 2, 16, '#FFF4EB');
    pxEllipse(ctx, 10, 10, 3, 3, '#FFF4EB');
    px(ctx, 9, 9, 2, 2, '#FF79B7');
    applyRegionOutline(ctx, 0, 0, 20, 20);
  } else if (kind === 'heart') {
    pxEllipse(ctx, 7, 7, 4, 4, '#FF79B7');
    pxEllipse(ctx, 13, 7, 4, 4, '#FF79B7');
    pxEllipse(ctx, 10, 11, 6, 5, '#E05297');
    pxLine(ctx, 6, 11, 10, 17, 4, '#E05297');
    pxLine(ctx, 14, 11, 10, 17, 4, '#FF79B7');
    px(ctx, 6, 6, 2, 2, '#FFF4EB');
    applyRegionOutline(ctx, 0, 0, 20, 20);
  } else if (kind === 'gremlin-orb') {
    pxEllipse(ctx, 9, 9, 6, 6, '#065F46');
    pxEllipse(ctx, 9, 9, 4, 4, '#34D399');
    px(ctx, 7, 7, 3, 3, '#FFF4EB');
    applyRegionOutline(ctx, 0, 0, 18, 18);
  } else if (kind === 'enchanted-orb') {
    pxEllipse(ctx, 10, 10, 7, 7, '#6D28D9');
    pxEllipse(ctx, 10, 10, 5, 5, '#EC4899');
    px(ctx, 8, 8, 4, 4, '#FFF4EB');
    applyRegionOutline(ctx, 0, 0, 20, 20);
  } else if (kind === 'rishi-shard') {
    pxLine(ctx, 11, 2, 11, 20, 6, '#B8863B');
    pxLine(ctx, 4, 11, 18, 11, 5, '#E9C77B');
    px(ctx, 9, 8, 4, 6, '#EF4444');
    applyRegionOutline(ctx, 0, 0, 22, 22);
  } else {
    const cMain = kind === 'bolt-violet' ? '#8B5CF6' : '#FF79B7';
    const cDark = kind === 'bolt-violet' ? '#5125A8' : '#8F2961';
    pxEllipse(ctx, 10, 10, 6, 6, cDark);
    pxEllipse(ctx, 10, 10, 4, 4, cMain);
    px(ctx, 8, 8, 3, 3, '#FFF4EB');
    applyRegionOutline(ctx, 0, 0, 20, 20);
  }
}

// ============================================================================
// TEXTURE & ANIMATION REGISTRATION (Uses real PNGs first when loaded!)
// ============================================================================

export function registerRetroPixelTextures(scene: Phaser.Scene) {
  // 1. Heroine Normal & Enraged (72x72, 11 frames) - skipped if custom PNG already loaded
  registerCanvasSheet(scene, 'heroine-normal-sheet', 72, 72, 11, (ctx, ox, oy, idx) =>
    drawHeroineFrame(ctx, ox, oy, idx, HEROINE_NORMAL_COLORS)
  );
  registerCanvasSheet(scene, 'heroine-enraged-sheet', 72, 72, 11, (ctx, ox, oy, idx) =>
    drawHeroineFrame(ctx, ox, oy, idx, HEROINE_ENRAGED_COLORS)
  );

  // 2. Princess Companion fallback (only generated if public PNG sheet wasn't loaded)
  registerCanvasSheet(scene, 'princess-sheet', 64, 64, 4, (ctx, ox, oy, idx) => {
    const bob = idx % 2 === 0 ? 0 : -2;
    pxEllipse(ctx, ox + 32, oy + 42 + bob, 14, 15, '#F49AC2');
    pxEllipse(ctx, ox + 32, oy + 45 + bob, 12, 12, '#FFF4EB');
    pxEllipse(ctx, ox + 32, oy + 20 + bob, 8, 8, '#FFE0C8');
    pxEllipse(ctx, ox + 32, oy + 15 + bob, 9, 5, '#E9C77B');
    px(ctx, ox + 28, oy + 9 + bob, 8, 3, '#E9C77B');
    applyRegionOutline(ctx, ox, oy, 64, 64);
  });

  // 3. Gremlin Imp (48x48, 4 frames)
  registerCanvasSheet(scene, 'gremlin-imp-sheet', 48, 48, 4, drawGremlinImpFrame);

  // 4. Stage Bosses: HATA (96x96), BUNNY (96x96), RISHI (112x112)
  registerCanvasSheet(scene, 'hata-boss-sheet', 96, 96, 4, drawHataBossFrame);
  registerCanvasSheet(scene, 'bunny-boss-sheet', 96, 96, 4, drawBunnyBossFrame);
  registerCanvasSheet(scene, 'rishi-boss-sheet', 112, 112, 4, drawRishiBossFrame);

  // 5. Projectiles, Slash Arcs & Pickups
  registerSingleTexture(scene, 'magic-bolt-pink', 20, 20, (ctx) => drawGemItem(ctx, 'bolt-pink'));
  registerSingleTexture(scene, 'magic-bolt-violet', 20, 20, (ctx) => drawGemItem(ctx, 'bolt-violet'));
  registerSingleTexture(scene, 'gremlin-orb', 18, 18, (ctx) => drawGemItem(ctx, 'gremlin-orb'));
  registerSingleTexture(scene, 'enchanted-orb', 20, 20, (ctx) => drawGemItem(ctx, 'enchanted-orb'));
  registerSingleTexture(scene, 'rishi-shard', 22, 22, (ctx) => drawGemItem(ctx, 'rishi-shard'));
  registerSingleTexture(scene, 'star-shard', 20, 20, (ctx) => drawGemItem(ctx, 'shard'));
  registerSingleTexture(scene, 'heart-pickup', 20, 20, (ctx) => drawGemItem(ctx, 'heart'));
  registerSingleTexture(scene, 'magic-slash-pink', 56, 56, (ctx) =>
    drawCrescentSlash(ctx, '#FF79B7', '#8F2961')
  );
  registerSingleTexture(scene, 'magic-slash-violet', 56, 56, (ctx) =>
    drawCrescentSlash(ctx, '#A855F7', '#5125A8')
  );
  registerSingleTexture(scene, 'light-bloom', 128, 128, drawLightBloom);

  // 6. Hi-Bit Environment Tiles & Architecture
  registerSingleTexture(scene, 'ground-tile', 32, 32, (ctx) => drawCobbleGroundTile(ctx, 0));
  registerSingleTexture(scene, 'ground-tile-alt', 32, 32, (ctx) => drawCobbleGroundTile(ctx, 1));
  registerSingleTexture(scene, 'ground-tile-deep', 32, 32, drawDeepMasonryTile);
  registerSingleTexture(scene, 'platform-tile', 32, 24, drawRuneBridgePlatform);
  registerSingleTexture(scene, 'shrine-unlit', 64, 96, (ctx) => drawSanctuaryShrine(ctx, false));
  registerSingleTexture(scene, 'shrine-lit', 64, 96, (ctx) => drawSanctuaryShrine(ctx, true));
  registerSingleTexture(scene, 'forest-lantern', 28, 72, drawForestLantern);
  registerSingleTexture(scene, 'fg-foliage', 160, 64, drawForegroundFoliage);

  // 7. Crisp sparkle motes & procedural sky fallback
  registerSingleTexture(scene, 'sparkle-pixel', 4, 4, (ctx) => {
    px(ctx, 1, 0, 2, 4, '#FFF4EB');
    px(ctx, 0, 1, 4, 2, '#FFF4EB');
  });

  registerSingleTexture(scene, 'pixel-moon', 48, 48, (ctx) => {
    for (let y = 0; y < 48; y++) {
      for (let x = 0; x < 48; x++) {
        const dx = x - 24;
        const dy = y - 24;
        if (dx * dx + dy * dy <= 400) {
          ctx.fillStyle = dx + dy < -6 ? '#FFF4EB' : '#F49AC2';
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  });

  registerSingleTexture(scene, 'pixel-tree-far', 48, 140, (ctx) => {
    px(ctx, 20, 60, 8, 80, '#18142C');
    pxEllipse(ctx, 24, 42, 20, 28, '#241B3E');
  });

  registerSingleTexture(scene, 'pixel-tree-mid', 64, 170, (ctx) => {
    px(ctx, 26, 52, 12, 118, '#140E24');
    pxEllipse(ctx, 32, 42, 24, 24, '#1D1230');
  });
}

function clampFrames(scene: Phaser.Scene, key: string, indices: number[]): number[] {
  const tex = scene.textures.get(key);
  const max = Math.max(0, (tex?.frameTotal ?? 2) - 2);
  return indices.map((n) => Math.min(n, max));
}

export function registerRetroAnimations(scene: Phaser.Scene) {
  if (!scene.anims.exists('heroine-normal-idle')) {
    const hIdle = clampFrames(scene, 'heroine-normal-sheet', [0, 1, 2, 3]);
    const hRun = clampFrames(scene, 'heroine-normal-sheet', [4, 5, 6, 7]);
    const [hJump] = clampFrames(scene, 'heroine-normal-sheet', [8]);
    const [hAtk] = clampFrames(scene, 'heroine-normal-sheet', [9]);
    const [hDodge] = clampFrames(scene, 'heroine-normal-sheet', [10]);

    scene.anims.create({
      key: 'heroine-normal-idle',
      frames: scene.anims.generateFrameNumbers('heroine-normal-sheet', { frames: hIdle }),
      frameRate: 5,
      repeat: -1,
    });
    scene.anims.create({
      key: 'heroine-normal-run',
      frames: scene.anims.generateFrameNumbers('heroine-normal-sheet', { frames: hRun }),
      frameRate: 10,
      repeat: -1,
    });
    scene.anims.create({
      key: 'heroine-normal-jump',
      frames: [{ key: 'heroine-normal-sheet', frame: hJump }],
      frameRate: 1,
    });
    scene.anims.create({
      key: 'heroine-normal-attack',
      frames: [{ key: 'heroine-normal-sheet', frame: hAtk }],
      frameRate: 1,
    });
    scene.anims.create({
      key: 'heroine-normal-dodge',
      frames: [{ key: 'heroine-normal-sheet', frame: hDodge }],
      frameRate: 1,
    });
  }

  if (!scene.anims.exists('heroine-enraged-idle')) {
    const eIdle = clampFrames(scene, 'heroine-enraged-sheet', [0, 1, 2, 3]);
    const eRun = clampFrames(scene, 'heroine-enraged-sheet', [4, 5, 6, 7]);
    const [eJump] = clampFrames(scene, 'heroine-enraged-sheet', [8]);
    const [eAtk] = clampFrames(scene, 'heroine-enraged-sheet', [9]);
    const [eDodge] = clampFrames(scene, 'heroine-enraged-sheet', [10]);

    scene.anims.create({
      key: 'heroine-enraged-idle',
      frames: scene.anims.generateFrameNumbers('heroine-enraged-sheet', { frames: eIdle }),
      frameRate: 6,
      repeat: -1,
    });
    scene.anims.create({
      key: 'heroine-enraged-run',
      frames: scene.anims.generateFrameNumbers('heroine-enraged-sheet', { frames: eRun }),
      frameRate: 12,
      repeat: -1,
    });
    scene.anims.create({
      key: 'heroine-enraged-jump',
      frames: [{ key: 'heroine-enraged-sheet', frame: eJump }],
      frameRate: 1,
    });
    scene.anims.create({
      key: 'heroine-enraged-attack',
      frames: [{ key: 'heroine-enraged-sheet', frame: eAtk }],
      frameRate: 1,
    });
    scene.anims.create({
      key: 'heroine-enraged-dodge',
      frames: [{ key: 'heroine-enraged-sheet', frame: eDodge }],
      frameRate: 1,
    });
  }

  if (!scene.anims.exists('princess-float')) {
    const pFrames = clampFrames(scene, 'princess-sheet', [0, 1, 2, 3]);
    scene.anims.create({
      key: 'princess-float',
      frames: scene.anims.generateFrameNumbers('princess-sheet', { frames: pFrames }),
      frameRate: 6,
      repeat: -1,
    });
  }

  if (!scene.anims.exists('gremlin-imp-walk')) {
    const iFrames = clampFrames(scene, 'gremlin-imp-sheet', [0, 1, 2, 3]);
    scene.anims.create({
      key: 'gremlin-imp-walk',
      frames: scene.anims.generateFrameNumbers('gremlin-imp-sheet', { frames: iFrames }),
      frameRate: 7,
      repeat: -1,
    });
  }

  if (!scene.anims.exists('hata-boss-hover')) {
    const bFrames = clampFrames(scene, 'hata-boss-sheet', [0, 1, 2, 3]);
    scene.anims.create({
      key: 'hata-boss-hover',
      frames: scene.anims.generateFrameNumbers('hata-boss-sheet', { frames: bFrames }),
      frameRate: 6,
      repeat: -1,
    });
  }

  if (!scene.anims.exists('bunny-boss-hover')) {
    const bunnyFrames = clampFrames(scene, 'bunny-boss-sheet', [0, 1, 2, 3]);
    scene.anims.create({
      key: 'bunny-boss-hover',
      frames: scene.anims.generateFrameNumbers('bunny-boss-sheet', { frames: bunnyFrames }),
      frameRate: 7,
      repeat: -1,
    });
  }

  if (!scene.anims.exists('rishi-boss-hover')) {
    const rishiFrames = clampFrames(scene, 'rishi-boss-sheet', [0, 1, 2, 3]);
    scene.anims.create({
      key: 'rishi-boss-hover',
      frames: scene.anims.generateFrameNumbers('rishi-boss-sheet', { frames: rishiFrames }),
      frameRate: 5,
      repeat: -1,
    });
  }
}

export const PIXEL_PORTRAITS: Record<string, string[]> = {
  'heroine-portrait-normal': [
    '....kkkkkkkk....',
    '...kllllllllk...',
    '..kllppppppplk..',
    '..klpksssskplk..',
    '.kllpksssskpllk.',
    '.klpkskwskskplk.',
    '.klpksssssskplk.',
    '..kpkssppsskpk..',
    '..kkkkaaaakkkk..',
    '..klkmmmmmmklk..',
    '.kllkmgppgmkllk.',
    '.klpkdppppddkpk.',
    '..kk.kmmmmk.kk..',
    '.....kddddk.....',
    '....kkkkkkkk....',
    '................',
  ],
  'heroine-portrait-enraged': [
    '....kkkkkkkk....',
    '...kllllllllk...',
    '..kllvvvvvvvlk..',
    '..klvksssskvlk..',
    '.kllvksssskvllk.',
    '.klvkskwskskvlk.',
    '.klvkwwwwwwkvlk.',
    '..kvkssvvsskvk..',
    '..kkkkaaaakkkk..',
    '..klkuuuuuuklk..',
    '.kllkugvvgukul.',
    '.klvkdvvvvddkvk.',
    '..kk.kuuuuk.kk..',
    '.....kddddk.....',
    '....kkkkkkkk....',
    '................',
  ],
  'princess-portrait': [
    '.....g.gg.g.....',
    '....gggggggg....',
    '...kllllllllk...',
    '..klllwwwwlllk..',
    '..kllksssskllk..',
    '..klkskwsksklk..',
    '..klkssssssklk..',
    '...kkssppsskk...',
    '...kkkaaaakkk...',
    '..kggppppppggk..',
    '..kllppwwppllk..',
    '..kllppppppllk..',
    '...kllllllllk...',
    '...kkkkkkkkkk...',
    '................',
    '................',
  ],
  'boss-hata-portrait': [
    '.kk..........kk.',
    'keek..kkkk..keek',
    '.keekfffffekeek.',
    '..kfeffffffefk..',
    '..kfeeeeeeeefk..',
    '..kfeerkkreefk..',
    '..keeeeeeeeeek..',
    '...keewwwwwek...',
    '...kffffffffk...',
    '..kffmmmmmmffk..',
    '..kfmggggggmfk..',
    '..kfmmmmmmmmfk..',
    '...kffffffffk...',
    '...kkkkkkkkkk...',
    '................',
    '................',
  ],
  'boss-bunny-portrait': [
    '...kk......kk...',
    '..kppk....kppk..',
    '..kplk....kplk..',
    '...kpk....kpk...',
    '...kkkkkkkkkk...',
    '..kllllllllllk..',
    '..klksssssskllk.',
    '..klksrssrskllk.',
    '..klksssssskllk.',
    '...kkssppsskk...',
    '...kkkaaaakkk...',
    '..kmmppppppmmk..',
    '..kmddddddddmk..',
    '...kkkkkkkkkk...',
    '................',
    '................',
  ],
  'boss-rishi-portrait': [
    '................',
    '..gg.kkkkkk.gg..',
    '.gwwkddddddkwwg.',
    '.gwkddddddddkwg.',
    '..kddrrrrrrddk..',
    '..kddddddddddk..',
    '.kwwddddddddwwk.',
    '.gwwdkkkkkkdwwg.',
    '..kkdaaaaaadkk..',
    '..kggggggggggk..',
    '.kggooodddoooggk',
    '.kggoooooooooggk',
    '..kkkkkkkkkkkk..',
    '................',
    '................',
    '................',
  ],
};
