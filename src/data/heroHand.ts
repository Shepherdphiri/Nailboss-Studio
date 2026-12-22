import type { FingerKey, FingerNailConfig, HandToneId, NailLength, NailShape } from '../types/nail.ts';

export const HERO_HAND_IMAGE_URL = '/src/assets/images/inspo_dark_diverse_1797943788989.jpg';
export const HERO_HAND_WIDTH = 896;
export const HERO_HAND_HEIGHT = 1200;

export const HERO_DEFAULT_BASE_COLOR = '#DFB6B2';
export const HERO_DEFAULT_TIP_COLOR = '#C99B87';

export interface HeroNailMask {
  id: string;
  finger: FingerKey;
  hand: 'top' | 'bottom';
  /** Cuticle center in percent 0..100 of 896x1200 image */
  c: [number, number];
  /** Nail tip apex in percent 0..100 of 896x1200 image */
  t: [number, number];
  /** Half-width on left side of cuticle->tip vector (in % of width) */
  wl: number;
  /** Half-width on right side of cuticle->tip vector (in % of width) */
  wr: number;
  /** Profile widest point along cuticle->tip [0..1] */
  pk: number;
  /** Cuticle shoulder fullness exponent */
  ep: number;
  /** Tip taper fullness exponent */
  te: number;
  /** Where original French tip smile line starts along axis [0..1] */
  frenchStart: number;
  /** Smile line curve sweep back toward cuticle */
  frenchSweep: number;
}

/**
 * Pixel-verified nail anchors for both stacked hands in
 * /src/assets/images/inspo_dark_diverse_1797943788989.jpg (896x1200).
 */
export const HERO_NAIL_MASKS: HeroNailMask[] = [
  // Top hand (right hand resting on top, fingers angled down-left)
  { id: 'top-thumb',  finger: 'thumb',  hand: 'top',    c: [37.2, 21.7], t: [27.4, 22.7], wl: 1.15, wr: 1.85, pk: 0.34, ep: 0.56, te: 0.60, frenchStart: 0.58, frenchSweep: 0.16 },
  { id: 'top-index',  finger: 'index',  hand: 'top',    c: [35.1, 31.8], t: [26.6, 41.4], wl: 3.15, wr: 2.95, pk: 0.32, ep: 0.55, te: 0.60, frenchStart: 0.62, frenchSweep: 0.18 },
  { id: 'top-middle', finger: 'middle', hand: 'top',    c: [40.4, 40.3], t: [30.9, 50.8], wl: 3.45, wr: 3.25, pk: 0.32, ep: 0.55, te: 0.60, frenchStart: 0.62, frenchSweep: 0.19 },
  { id: 'top-ring',   finger: 'ring',   hand: 'top',    c: [52.7, 43.3], t: [42.2, 53.3], wl: 3.75, wr: 3.45, pk: 0.34, ep: 0.52, te: 0.58, frenchStart: 0.66, frenchSweep: 0.16 },
  { id: 'top-pinky',  finger: 'pinky',  hand: 'top',    c: [68.7, 44.8], t: [58.8, 53.0], wl: 3.20, wr: 3.00, pk: 0.34, ep: 0.55, te: 0.60, frenchStart: 0.60, frenchSweep: 0.18 },
  // Bottom hand (left hand underneath, fingers angled down-right)
  { id: 'bot-index',  finger: 'index',  hand: 'bottom', c: [72.3, 61.4], t: [83.2, 71.9], wl: 3.15, wr: 3.15, pk: 0.32, ep: 0.55, te: 0.60, frenchStart: 0.64, frenchSweep: 0.18 },
  { id: 'bot-middle', finger: 'middle', hand: 'bottom', c: [68.2, 70.5], t: [79.4, 81.0], wl: 3.35, wr: 3.45, pk: 0.32, ep: 0.55, te: 0.60, frenchStart: 0.62, frenchSweep: 0.18 },
  { id: 'bot-ring',   finger: 'ring',   hand: 'bottom', c: [56.5, 72.5], t: [68.1, 82.6], wl: 3.75, wr: 3.60, pk: 0.34, ep: 0.52, te: 0.58, frenchStart: 0.66, frenchSweep: 0.16 },
  { id: 'bot-pinky',  finger: 'pinky',  hand: 'bottom', c: [35.4, 71.0], t: [45.7, 79.1], wl: 3.10, wr: 3.10, pk: 0.32, ep: 0.55, te: 0.60, frenchStart: 0.60, frenchSweep: 0.18 },
];

export interface SkinToneTransform {
  isOriginal?: boolean;
  gamma: number;
  satScale: number;
  rMul: number;
  gMul: number;
  bMul: number;
  lift: number;
}

export const HERO_SKIN_TONE_PARAMS: Record<HandToneId, SkinToneTransform> = {
  'deep-ebony':  { isOriginal: true, gamma: 1.0,  satScale: 1.0,  rMul: 1.0,  gMul: 1.0,  bMul: 1.0,  lift: 0.0 },
  'warm-bronze': { gamma: 0.72, satScale: 0.96, rMul: 1.06, gMul: 0.96, bMul: 0.87, lift: 0.015 },
  'olive-med':   { gamma: 0.58, satScale: 0.90, rMul: 1.07, gMul: 0.99, bMul: 0.83, lift: 0.03 },
  'east-asian':  { gamma: 0.47, satScale: 0.80, rMul: 1.10, gMul: 0.97, bMul: 0.85, lift: 0.065 },
  'fair-rose':   { gamma: 0.40, satScale: 0.75, rMul: 1.12, gMul: 0.95, bMul: 0.90, lift: 0.09 },
};

export function getHeroLengthScale(length: NailLength): number {
  switch (length) {
    case 'Extra Short':
      return 0.62;
    case 'Short':
      return 0.76;
    case 'Medium':
      return 0.89;
    case 'Long':
      return 1.0;
    case 'Extra Long':
      return 1.24;
  }
}

function originalAlmondWidth(s: number, pk: number, ep: number, te: number): number {
  if (s <= 0 || s >= 1) return 0;
  if (s < pk) return Math.pow(Math.sin((s / pk) * (Math.PI / 2)), ep);
  return Math.pow(Math.cos(((s - pk) / (1 - pk)) * (Math.PI / 2)), te);
}

/**
 * Width profile multiplier in [0..1] along normalized nail axis s in [0..1]
 * (cuticle = 0, sculpted free-edge tip = 1).
 * Cuticle curve stays anchored to the real finger skin while the free edge
 * visibly sculpts into each distinct salon silhouette.
 */
function shapeWidthProfile(
  s: number,
  shape: NailShape,
  mask: HeroNailMask
): number {
  if (s <= 0 || s >= 1) return 0;

  // Natural rounded cuticle fold (0 .. 0.24)
  if (s < 0.24) {
    return Math.pow(Math.sin((s / 0.24) * (Math.PI / 2)), 0.56);
  }

  switch (shape) {
    case 'Square': {
      // Straight full-width sidewalls all the way to crisp corners
      if (s < 0.93) return 1.0;
      const u = (s - 0.93) / 0.07;
      return Math.max(0, 1.0 - Math.pow(u, 4.2));
    }
    case 'Squoval': {
      // Straight sidewalls with softly beveled square corners
      if (s < 0.84) return 1.0;
      const u = (s - 0.84) / 0.16;
      return Math.max(0, Math.pow(Math.max(0, 1 - Math.pow(u, 2.4)), 0.52));
    }
    case 'Coffin': {
      // Straight tapered sidewalls meeting a crisp flat tapered tip
      if (s < 0.34) return 1.0;
      if (s < 0.96) {
        const u = (s - 0.34) / (0.96 - 0.34);
        return 1.0 - u * 0.52; // flat tip width = 48% of nail bed width
      }
      const u = (s - 0.96) / 0.04;
      return 0.48 * Math.max(0, 1 - Math.pow(u, 3.6));
    }
    case 'Stiletto': {
      // Dramatic sharp sculpted dagger taper
      if (s < 0.30) return 1.0;
      const u = (s - 0.30) / 0.70;
      return Math.pow(Math.cos(u * (Math.PI / 2)), 1.38);
    }
    case 'Round': {
      // Full natural circular fingertip dome
      if (s < 0.58) return 1.0;
      const u = (s - 0.58) / 0.42;
      return Math.sqrt(Math.max(0, 1 - u * u));
    }
    case 'Oval': {
      // Smooth classic tapered oval arch
      if (s < 0.44) return 1.0;
      const u = (s - 0.44) / 0.56;
      return Math.pow(Math.cos(u * (Math.PI / 2)), 0.46);
    }
    case 'Almond':
    default:
      return originalAlmondWidth(s, mask.pk, mask.ep, mask.te);
  }
}

export function getHeroNailPolygon(
  mask: HeroNailMask,
  shrinkPx = 0,
  steps = 36,
  shape: NailShape = 'Almond',
  length: NailLength = 'Long'
): Array<[number, number]> {
  const cx = (mask.c[0] / 100) * HERO_HAND_WIDTH;
  const cy = (mask.c[1] / 100) * HERO_HAND_HEIGHT;
  const tx = (mask.t[0] / 100) * HERO_HAND_WIDTH;
  const ty = (mask.t[1] / 100) * HERO_HAND_HEIGHT;
  const origDx = tx - cx;
  const origDy = ty - cy;
  const origL = Math.hypot(origDx, origDy);
  const ux = origDx / origL;
  const uy = origDy / origL;
  const nx = -uy;
  const ny = ux;

  // Keep thumb tip length gently proportioned even on Extra Long
  const rawScale = getHeroLengthScale(length);
  const lenScale = mask.id === 'top-thumb' ? Math.min(rawScale, 1.05) : rawScale;
  const dx = origDx * lenScale;
  const dy = origDy * lenScale;

  // Square / Coffin / Squoval need full-width sidewall presence visually
  const widthBoost = shape === 'Square' ? 1.06 : shape === 'Squoval' ? 1.04 : 1.0;
  const wl = Math.max(2, (mask.wl / 100) * HERO_HAND_WIDTH * widthBoost - shrinkPx);
  const wr = Math.max(2, (mask.wr / 100) * HERO_HAND_WIDTH * widthBoost - shrinkPx);

  const isExactOriginal = shape === 'Almond' && length === 'Long';
  const pts: Array<[number, number]> = [];

  for (let i = 0; i <= steps; i++) {
    const s = i / steps;
    const k = isExactOriginal
      ? originalAlmondWidth(s, mask.pk, mask.ep, mask.te)
      : shapeWidthProfile(s, shape, mask);
    pts.push([cx + dx * s + nx * wr * k, cy + dy * s + ny * wr * k]);
  }
  for (let i = steps - 1; i > 0; i--) {
    const s = i / steps;
    const k = isExactOriginal
      ? originalAlmondWidth(s, mask.pk, mask.ep, mask.te)
      : shapeWidthProfile(s, shape, mask);
    pts.push([cx + dx * s - nx * wl * k, cy + dy * s - ny * wl * k]);
  }
  return pts;
}

export function getHeroNailFrame(
  mask: HeroNailMask,
  shape: NailShape = 'Almond',
  length: NailLength = 'Long'
) {
  const cx = (mask.c[0] / 100) * HERO_HAND_WIDTH;
  const cy = (mask.c[1] / 100) * HERO_HAND_HEIGHT;
  const tx = (mask.t[0] / 100) * HERO_HAND_WIDTH;
  const ty = (mask.t[1] / 100) * HERO_HAND_HEIGHT;
  const origDx = tx - cx;
  const origDy = ty - cy;
  const origLength = Math.hypot(origDx, origDy);
  const angle = Math.atan2(origDy, origDx); // +x axis points cuticle -> tip
  const rawScale = getHeroLengthScale(length);
  const lenScale = mask.id === 'top-thumb' ? Math.min(rawScale, 1.05) : rawScale;
  const widthBoost = shape === 'Square' ? 1.06 : shape === 'Squoval' ? 1.04 : 1.0;
  const wl = (mask.wl / 100) * HERO_HAND_WIDTH * widthBoost;
  const wr = (mask.wr / 100) * HERO_HAND_WIDTH * widthBoost;
  return {
    cx,
    cy,
    tx: cx + origDx * lenScale,
    ty: cy + origDy * lenScale,
    origLength,
    length: origLength * lenScale,
    ux: origDx / origLength,
    uy: origDy / origLength,
    nx: -(origDy / origLength),
    ny: origDx / origLength,
    angle,
    wl,
    wr,
    width: wl + wr,
  };
}

export function traceHeroNailPath(
  ctx: CanvasRenderingContext2D,
  mask: HeroNailMask,
  shrinkPx = 0,
  shape: NailShape = 'Almond',
  length: NailLength = 'Long'
): void {
  const pts = getHeroNailPolygon(mask, shrinkPx, 36, shape, length);
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.closePath();
}

export function pointInPolygon(x: number, y: number, poly: Array<[number, number]>): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i];
    const [xj, yj] = poly[j];
    const intersect = yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi;
    if (intersect) inside = !inside;
  }
  return inside;
}

export function hitTestHeroNail(
  normX: number,
  normY: number,
  fingers?: Record<FingerKey, FingerNailConfig>
): HeroNailMask | null {
  const px = normX * HERO_HAND_WIDTH;
  const py = normY * HERO_HAND_HEIGHT;
  for (const mask of HERO_NAIL_MASKS) {
    const cfg = fingers?.[mask.finger];
    const activePoly = getHeroNailPolygon(
      mask,
      -4,
      28,
      cfg?.shape ?? 'Almond',
      cfg?.length ?? 'Long'
    );
    if (pointInPolygon(px, py, activePoly)) {
      return mask;
    }
    const basePoly = getHeroNailPolygon(mask, -4, 24, 'Almond', 'Long');
    if (pointInPolygon(px, py, basePoly)) {
      return mask;
    }
  }
  return null;
}

function parseHexRgb(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 200,
      parseInt(clean[1] + clean[1], 16) || 170,
      parseInt(clean[2] + clean[2], 16) || 170,
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 200,
      parseInt(clean.slice(2, 4), 16) || 170,
      parseInt(clean.slice(4, 6), 16) || 170,
    ];
  }
  return [200, 170, 170];
}

function rgbToHexStr(r: number, g: number, b: number): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${c(r).toString(16).padStart(2, '0')}${c(g).toString(16).padStart(2, '0')}${c(b).toString(16).padStart(2, '0')}`;
}

function mixHexStr(a: string, b: string, t: number): string {
  const [r1, g1, b1] = parseHexRgb(a);
  const [r2, g2, b2] = parseHexRgb(b);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHexStr(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function getHexLum(hex: string): number {
  const [r, g, b] = parseHexRgb(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function smoothstep(e0: number, e1: number, x: number): number {
  const t = Math.max(0, Math.min(1, (x - e0) / (e1 - e0)));
  return t * t * (3 - 2 * t);
}

/**
 * Strictly checks EVERY single editable property so changing shape, length,
 * colour, tip, finish, glitter, nail art, OR ring-finger pearls immediately updates!
 */
export function isHeroNailUnmodified(cfg: FingerNailConfig, finger: FingerKey): boolean {
  const isRing = finger === 'ring';
  const baseSame = cfg.baseColor.toLowerCase() === HERO_DEFAULT_BASE_COLOR.toLowerCase();
  const tipSame = cfg.tipColor.toLowerCase() === HERO_DEFAULT_TIP_COLOR.toLowerCase();
  const expectedArt = isRing ? 'Rhinestones' : 'French Tips';
  const artUnchanged =
    cfg.artStyle === expectedArt || (isRing && cfg.artStyle === 'French Tips' && cfg.hasRhinestones);

  return (
    cfg.shape === 'Almond' &&
    cfg.length === 'Long' &&
    cfg.finish === 'Chrome' &&
    baseSame &&
    tipSame &&
    cfg.hasFrenchTip === true &&
    cfg.hasGlitter === false &&
    cfg.hasRhinestones === isRing &&
    artUnchanged
  );
}

// Per-session offscreen caches so dragging sliders/colours runs at 60fps
let cachedBaseImageData: ImageData | null = null;
let cachedNailExclAlpha: Uint8Array | null = null;
const cachedToneCanvases = new Map<HandToneId, HTMLCanvasElement>();

function ensureSourceCaches(img: HTMLImageElement): {
  baseData: ImageData;
  exclAlpha: Uint8Array;
} {
  if (cachedBaseImageData && cachedNailExclAlpha) {
    return { baseData: cachedBaseImageData, exclAlpha: cachedNailExclAlpha };
  }

  const rawCanvas = document.createElement('canvas');
  rawCanvas.width = HERO_HAND_WIDTH;
  rawCanvas.height = HERO_HAND_HEIGHT;
  const rctx = rawCanvas.getContext('2d', { willReadFrequently: true })!;
  rctx.drawImage(img, 0, 0, HERO_HAND_WIDTH, HERO_HAND_HEIGHT);
  cachedBaseImageData = rctx.getImageData(0, 0, HERO_HAND_WIDTH, HERO_HAND_HEIGHT);

  const maskCanvas = document.createElement('canvas');
  maskCanvas.width = HERO_HAND_WIDTH;
  maskCanvas.height = HERO_HAND_HEIGHT;
  const mctx = maskCanvas.getContext('2d', { willReadFrequently: true })!;
  mctx.fillStyle = '#000000';
  mctx.fillRect(0, 0, HERO_HAND_WIDTH, HERO_HAND_HEIGHT);
  mctx.save();
  mctx.filter = 'blur(0.9px)';
  mctx.fillStyle = '#FFFFFF';
  for (const nail of HERO_NAIL_MASKS) {
    traceHeroNailPath(mctx, nail, 2.8, 'Almond', 'Long');
    mctx.fill();
  }
  mctx.restore();
  const mdata = mctx.getImageData(0, 0, HERO_HAND_WIDTH, HERO_HAND_HEIGHT).data;
  const alpha = new Uint8Array(HERO_HAND_WIDTH * HERO_HAND_HEIGHT);
  for (let i = 0; i < alpha.length; i++) {
    alpha[i] = mdata[i * 4];
  }
  cachedNailExclAlpha = alpha;
  return { baseData: cachedBaseImageData, exclAlpha: cachedNailExclAlpha };
}

function getToneShiftedCanvas(
  img: HTMLImageElement,
  tone: HandToneId
): HTMLCanvasElement {
  const existing = cachedToneCanvases.get(tone);
  if (existing) return existing;

  const canvas = document.createElement('canvas');
  canvas.width = HERO_HAND_WIDTH;
  canvas.height = HERO_HAND_HEIGHT;
  const ctx = canvas.getContext('2d')!;
  const params = HERO_SKIN_TONE_PARAMS[tone];

  if (params.isOriginal) {
    ctx.drawImage(img, 0, 0, HERO_HAND_WIDTH, HERO_HAND_HEIGHT);
    cachedToneCanvases.set(tone, canvas);
    return canvas;
  }

  const { baseData, exclAlpha } = ensureSourceCaches(img);
  const src = baseData.data;
  const out = ctx.createImageData(HERO_HAND_WIDTH, HERO_HAND_HEIGHT);
  const dst = out.data;
  const { gamma, satScale, rMul, gMul, bMul, lift } = params;

  for (let i = 0, p = 0; i < exclAlpha.length; i++, p += 4) {
    const r = src[p];
    const g = src[p + 1];
    const b = src[p + 2];
    const ex = exclAlpha[i] / 255;

    const warmth = r - b;
    const rg = r - g;
    const lumRaw = 0.299 * r + 0.587 * g + 0.114 * b;
    const pearlExcl = smoothstep(200, 232, lumRaw) * (1 - smoothstep(14, 32, warmth));
    const wSkin =
      smoothstep(10, 28, warmth) *
      smoothstep(2, 14, rg) *
      smoothstep(16, 40, r) *
      (1 - ex) *
      (1 - pearlExcl);

    if (wSkin <= 0.004) {
      dst[p] = r;
      dst[p + 1] = g;
      dst[p + 2] = b;
      dst[p + 3] = 255;
      continue;
    }

    const rf = r / 255;
    const gf = g / 255;
    const bf = b / 255;
    let rl = Math.min(1, Math.max(0, Math.pow(rf, gamma) * rMul + lift));
    let gl = Math.min(1, Math.max(0, Math.pow(gf, gamma) * gMul + lift * 0.88));
    let bl = Math.min(1, Math.max(0, Math.pow(bf, gamma) * bMul + lift * 0.78));

    const lum = 0.299 * rl + 0.587 * gl + 0.114 * bl;
    rl = Math.min(1, Math.max(0, lum + (rl - lum) * satScale));
    gl = Math.min(1, Math.max(0, lum + (gl - lum) * satScale));
    bl = Math.min(1, Math.max(0, lum + (bl - lum) * satScale));

    dst[p] = Math.round((rf * (1 - wSkin) + rl * wSkin) * 255);
    dst[p + 1] = Math.round((gf * (1 - wSkin) + gl * wSkin) * 255);
    dst[p + 2] = Math.round((bf * (1 - wSkin) + bl * wSkin) * 255);
    dst[p + 3] = 255;
  }

  ctx.putImageData(out, 0, 0);
  cachedToneCanvases.set(tone, canvas);
  return canvas;
}

/**
 * Samples the real background pixels just past the original nail tip so when
 * the user shortens or narrows a nail (e.g. Short, Extra Short, Stiletto),
 * the old protruding almond tip blends naturally into the hand/velvet behind it.
 */
function sampleTipBackdropRgb(
  toneCtx: CanvasRenderingContext2D,
  mask: HeroNailMask
): string {
  const frame = getHeroNailFrame(mask, 'Almond', 'Long');
  const samples: Array<[number, number]> = [
    [frame.tx + frame.ux * 10, frame.ty + frame.uy * 10],
    [frame.tx + frame.ux * 18, frame.ty + frame.uy * 18],
    [frame.cx + frame.ux * frame.origLength * 0.82 + frame.nx * (frame.wr + 10), frame.cy + frame.uy * frame.origLength * 0.82 + frame.ny * (frame.wr + 10)],
    [frame.cx + frame.ux * frame.origLength * 0.82 - frame.nx * (frame.wl + 10), frame.cy + frame.uy * frame.origLength * 0.82 - frame.ny * (frame.wl + 10)],
  ];
  let sumR = 0;
  let sumG = 0;
  let sumB = 0;
  let count = 0;
  for (const [sx, sy] of samples) {
    const px = Math.max(0, Math.min(HERO_HAND_WIDTH - 1, Math.round(sx)));
    const py = Math.max(0, Math.min(HERO_HAND_HEIGHT - 1, Math.round(sy)));
    const d = toneCtx.getImageData(px, py, 1, 1).data;
    sumR += d[0];
    sumG += d[1];
    sumB += d[2];
    count += 1;
  }
  return count ? rgbToHexStr(sumR / count, sumG / count, sumB / count) : '#261C24';
}

export function renderHeroHandToCanvas(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement,
  fingers: Record<FingerKey, FingerNailConfig>,
  handTone: HandToneId,
  options?: {
    selectedFinger?: FingerKey | null;
    hoveredFinger?: FingerKey | null;
    showHighlights?: boolean;
    watermark?: boolean;
  }
): void {
  const toneCanvas = getToneShiftedCanvas(img, handTone);
  const toneCtx = toneCanvas.getContext('2d', { willReadFrequently: true });
  ctx.clearRect(0, 0, HERO_HAND_WIDTH, HERO_HAND_HEIGHT);
  ctx.drawImage(toneCanvas, 0, 0);

  for (const nail of HERO_NAIL_MASKS) {
    const cfg = fingers[nail.finger];
    if (isHeroNailUnmodified(cfg, nail.finger)) continue;

    const frame = getHeroNailFrame(nail, cfg.shape, cfg.length);
    const { cx, cy, length, angle, wl, wr } = frame;
    const shapeOrLengthChanged = cfg.shape !== 'Almond' || cfg.length !== 'Long';

    // 0. If nail was shortened or narrowed (e.g. Short, Extra Short, Stiletto),
    // cleanly heal the exposed old almond tip behind it using local photo backdrop tone.
    if (shapeOrLengthChanged && toneCtx) {
      const bgHex = sampleTipBackdropRgb(toneCtx, nail);
      ctx.save();
      ctx.filter = 'blur(2.2px)';
      traceHeroNailPath(ctx, nail, -1.8, 'Almond', 'Long');
      ctx.clip();
      ctx.translate(frame.cx, frame.cy);
      ctx.rotate(frame.angle);
      const healGrad = ctx.createLinearGradient(frame.origLength * 0.42, 0, frame.origLength * 0.65, 0);
      healGrad.addColorStop(0, 'rgba(0,0,0,0)');
      healGrad.addColorStop(1, bgHex);
      ctx.fillStyle = healGrad;
      ctx.fillRect(
        frame.origLength * 0.40,
        -frame.wl * 1.45,
        frame.origLength * 0.72,
        (frame.wl + frame.wr) * 1.45
      );
      ctx.restore();
    }

    // Soft cast shadow under reshaped/extended nail so it sits naturally on the hand
    ctx.save();
    ctx.shadowColor = 'rgba(8,4,10,0.46)';
    ctx.shadowBlur = shapeOrLengthChanged ? 7 : 3;
    ctx.shadowOffsetX = nail.hand === 'top' ? -2 : 2;
    ctx.shadowOffsetY = 3;
    traceHeroNailPath(ctx, nail, -0.4, cfg.shape, cfg.length);
    ctx.fillStyle = cfg.baseColor;
    ctx.fill();
    ctx.restore();

    const baseLum = getHexLum(cfg.baseColor);
    const isDarkBase = baseLum < 0.42;
    const baseDeep = mixHexStr(cfg.baseColor, '#100810', isDarkBase ? 0.58 : 0.38);
    const baseCrown = mixHexStr(cfg.baseColor, '#FFF8F4', isDarkBase ? 0.24 : 0.36);
    const tipDark = mixHexStr(cfg.tipColor, '#261812', 0.42);
    const tipLight = mixHexStr(cfg.tipColor, '#FFFDF7', 0.54);
    const catShimmer = isDarkBase
      ? mixHexStr(cfg.baseColor, '#F8DCE6', 0.68)
      : mixHexStr(cfg.baseColor, '#FFFFFF', 0.80);
    const catCore = isDarkBase ? mixHexStr(cfg.baseColor, '#FFF7FA', 0.90) : '#FFFFFF';

    ctx.save();
    traceHeroNailPath(ctx, nail, -0.4, cfg.shape, cfg.length);
    ctx.clip();

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    // 1. Opaque sculpted gel base coat (ensures ring-finger pearls & old tips never stubbornly bleed through)
    if (cfg.artStyle === 'Ombré') {
      const om = ctx.createLinearGradient(0, 0, length, 0);
      om.addColorStop(0, cfg.baseColor);
      om.addColorStop(0.52, mixHexStr(cfg.baseColor, cfg.tipColor, 0.36));
      om.addColorStop(1, cfg.tipColor);
      ctx.globalAlpha = 0.94;
      ctx.fillStyle = om;
      ctx.fillRect(-8, -wl * 1.45, length + 16, (wl + wr) * 1.45);

      const aura = ctx.createRadialGradient(length * 0.48, 0, 2, length * 0.48, 0, (wl + wr) * 0.72);
      aura.addColorStop(0, cfg.tipColor);
      aura.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.52;
      ctx.fillStyle = aura;
      ctx.fillRect(-8, -wl * 1.45, length + 16, (wl + wr) * 1.45);
    } else {
      const bodyGrad = ctx.createLinearGradient(0, -wl, 0, wr);
      bodyGrad.addColorStop(0, baseDeep);
      bodyGrad.addColorStop(0.22, cfg.baseColor);
      bodyGrad.addColorStop(0.46, baseCrown);
      bodyGrad.addColorStop(0.76, cfg.baseColor);
      bodyGrad.addColorStop(1, baseDeep);
      ctx.globalAlpha = nail.finger === 'ring' ? 0.96 : 0.92;
      ctx.fillStyle = bodyGrad;
      ctx.fillRect(-8, -wl * 1.45, length + 16, (wl + wr) * 1.45);
    }

    // Gentle real-photo shading only when keeping the unmodified ring-free contour
    if (!shapeOrLengthChanged && nail.finger !== 'ring') {
      ctx.globalCompositeOperation = 'multiply';
      ctx.globalAlpha = isDarkBase ? 0.36 : 0.20;
      ctx.save();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(img, 0, 0, HERO_HAND_WIDTH, HERO_HAND_HEIGHT);
      ctx.restore();
    }

    // Sculpted 3D lateral C-curve shading
    ctx.globalCompositeOperation = 'source-over';
    ctx.globalAlpha = 1;
    const cCurve = ctx.createLinearGradient(0, -wl, 0, wr);
    cCurve.addColorStop(0, 'rgba(10,5,12,0.52)');
    cCurve.addColorStop(0.16, 'rgba(10,5,12,0.14)');
    cCurve.addColorStop(0.42, 'rgba(255,250,246,0.12)');
    cCurve.addColorStop(0.84, 'rgba(10,5,12,0.14)');
    cCurve.addColorStop(1, 'rgba(10,5,12,0.52)');
    ctx.fillStyle = cCurve;
    ctx.fillRect(-8, -wl * 1.45, length + 16, (wl + wr) * 1.45);

    // Metallic / sculpted tip gradient
    const tipGrad = ctx.createLinearGradient(length * 0.52, -wl, length, wr);
    tipGrad.addColorStop(0, tipDark);
    tipGrad.addColorStop(0.28, cfg.tipColor);
    tipGrad.addColorStop(0.50, tipLight);
    tipGrad.addColorStop(0.76, cfg.tipColor);
    tipGrad.addColorStop(1, tipDark);

    // 2. Classic French Tip adapted to each shape's free edge
    if (cfg.hasFrenchTip || cfg.artStyle === 'French Tips') {
      const tipDepth =
        cfg.shape === 'Square' || cfg.shape === 'Squoval'
          ? 0.72
          : cfg.shape === 'Coffin'
          ? 0.68
          : nail.frenchStart;
      const sweep =
        cfg.shape === 'Square' || cfg.shape === 'Squoval'
          ? 0.08
          : cfg.shape === 'Coffin'
          ? 0.11
          : nail.frenchSweep;
      const fStart = length * tipDepth;
      const fBack = length * (tipDepth - sweep);

      ctx.fillStyle = tipGrad;
      ctx.globalAlpha = 0.96;
      ctx.beginPath();
      ctx.moveTo(fBack, -wl * 1.38);
      ctx.quadraticCurveTo(fStart + length * 0.07, 0, fBack, wr * 1.38);
      ctx.lineTo(length + 14, wr * 1.38);
      ctx.lineTo(length + 14, -wl * 1.38);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = 'rgba(255,252,245,0.44)';
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(fBack, -wl * 1.3);
      ctx.quadraticCurveTo(fStart + length * 0.07, 0, fBack, wr * 1.3);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }

    // 3. Nail art styles
    if (cfg.artStyle === 'Marble') {
      ctx.strokeStyle = tipGrad;
      ctx.lineWidth = 2.0;
      ctx.globalAlpha = 0.88;
      ctx.beginPath();
      ctx.moveTo(length * 0.14, wr * 0.82);
      ctx.bezierCurveTo(length * 0.36, -wl * 0.25, length * 0.56, wr * 0.42, length * 0.84, -wl * 0.58);
      ctx.stroke();
      ctx.lineWidth = 1.1;
      ctx.beginPath();
      ctx.moveTo(length * 0.30, -wl * 0.72);
      ctx.bezierCurveTo(length * 0.48, wr * 0.12, length * 0.68, -wl * 0.14, length * 0.92, wr * 0.44);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (cfg.artStyle === 'Geometric') {
      ctx.strokeStyle = tipGrad;
      ctx.lineWidth = 2.3;
      ctx.beginPath();
      ctx.moveTo(length * 0.34, -wl * 1.1);
      ctx.lineTo(length * 0.56, wr * 1.1);
      ctx.moveTo(length * 0.52, -wl * 1.1);
      ctx.lineTo(length * 0.52, wr * 1.1);
      ctx.stroke();
    } else if (cfg.artStyle === 'Abstract') {
      ctx.strokeStyle = tipGrad;
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(length * 0.16, wr * 0.6);
      ctx.bezierCurveTo(length * 0.4, -wl * 0.6, length * 0.64, wr * 0.65, length * 0.86, -wl * 0.35);
      ctx.stroke();
    } else if (cfg.artStyle === 'Floral') {
      const fx = length * 0.46;
      ctx.fillStyle = '#FFFBF7';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.ellipse(fx + Math.cos(a) * 6.5, Math.sin(a) * 6.5, 3.8, 5.2, a, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = tipGrad;
      ctx.beginPath();
      ctx.arc(fx, 0, 3.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.artStyle === 'Animal Print') {
      for (const [sx, sy, sr] of [
        [0.28, -0.25, 0.22],
        [0.48, 0.24, 0.24],
        [0.68, -0.18, 0.20],
        [0.82, 0.16, 0.16],
      ]) {
        ctx.fillStyle = 'rgba(184,107,47,0.48)';
        ctx.beginPath();
        ctx.ellipse(length * sx, (wl + wr) * 0.5 * sy, (wl + wr) * (sr + 0.05), (wl + wr) * sr * 0.72, 0.3, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = 'rgba(40,18,8,0.88)';
        ctx.beginPath();
        ctx.ellipse(length * sx, (wl + wr) * 0.5 * sy, (wl + wr) * sr, (wl + wr) * sr * 0.65, 0.3, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (cfg.artStyle === 'Minimalist') {
      ctx.fillStyle = tipGrad;
      ctx.beginPath();
      ctx.arc(length * 0.20, 0, 2.8, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = tipGrad;
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(length * 0.54, -wl * 0.65);
      ctx.lineTo(length * 0.54, wr * 0.65);
      ctx.stroke();
    } else if (cfg.artStyle === '3D Art') {
      ctx.strokeStyle = 'rgba(255,255,255,0.45)';
      ctx.lineWidth = 5.5;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(length * 0.22, wr * 0.48);
      ctx.bezierCurveTo(length * 0.46, -wl * 0.38, length * 0.62, wr * 0.36, length * 0.84, -wl * 0.24);
      ctx.stroke();
      ctx.strokeStyle = 'rgba(255,255,255,0.92)';
      ctx.lineWidth = 1.8;
      ctx.stroke();
    }

    // 4. Finish optical pass
    if (cfg.finish === 'Cat Eye') {
      const vig = ctx.createRadialGradient(length * 0.48, 0, 2, length * 0.48, 0, length * 0.58);
      vig.addColorStop(0, 'rgba(255,235,244,0.14)');
      vig.addColorStop(1, 'rgba(8,4,10,0.52)');
      ctx.fillStyle = vig;
      ctx.fillRect(-8, -wl * 1.45, length + 16, (wl + wr) * 1.45);

      const beam = ctx.createLinearGradient(length * 0.14, -wl * 0.9, length * 0.86, wr * 0.9);
      beam.addColorStop(0.14, 'rgba(255,255,255,0)');
      beam.addColorStop(0.42, catShimmer);
      beam.addColorStop(0.50, catCore);
      beam.addColorStop(0.58, catShimmer);
      beam.addColorStop(0.86, 'rgba(255,255,255,0)');
      ctx.globalAlpha = 0.88;
      ctx.fillStyle = beam;
      ctx.fillRect(-8, -wl * 1.45, length + 16, (wl + wr) * 1.45);
      ctx.globalAlpha = 1;
    } else if (cfg.finish === 'Chrome' || cfg.finish === 'Metallic') {
      const chr = ctx.createLinearGradient(0, -wl, 0, wr);
      chr.addColorStop(0, 'rgba(12,8,16,0.44)');
      chr.addColorStop(0.24, 'rgba(255,255,255,0.22)');
      chr.addColorStop(0.38, 'rgba(255,255,255,0.82)');
      chr.addColorStop(0.52, 'rgba(30,20,30,0.26)');
      chr.addColorStop(0.74, 'rgba(255,245,238,0.44)');
      chr.addColorStop(1, 'rgba(12,8,16,0.44)');
      ctx.globalCompositeOperation = 'overlay';
      ctx.globalAlpha = 0.72;
      ctx.fillStyle = chr;
      ctx.fillRect(-8, -wl * 1.45, length + 16, (wl + wr) * 1.45);
      ctx.globalCompositeOperation = 'source-over';
      ctx.globalAlpha = 1;
    } else if (cfg.finish === 'Velvet') {
      const vel = ctx.createRadialGradient(length * 0.45, -wl * 0.1, 2, length * 0.45, 0, length * 0.56);
      vel.addColorStop(0, catShimmer);
      vel.addColorStop(0.45, 'rgba(255,240,245,0.18)');
      vel.addColorStop(1, 'rgba(10,6,12,0.42)');
      ctx.globalAlpha = 0.74;
      ctx.fillStyle = vel;
      ctx.fillRect(-8, -wl * 1.45, length + 16, (wl + wr) * 1.45);
      ctx.globalAlpha = 1;
    } else if (cfg.finish === 'Matte') {
      const mat = ctx.createRadialGradient(length * 0.42, 0, 2, length * 0.45, 0, length * 0.62);
      mat.addColorStop(0, 'rgba(255,250,246,0.24)');
      mat.addColorStop(1, 'rgba(16,12,18,0.22)');
      ctx.fillStyle = mat;
      ctx.fillRect(-8, -wl * 1.45, length + 16, (wl + wr) * 1.45);
    }

    // 5. Glitter micro flecks
    if (cfg.hasGlitter || cfg.finish === 'Glitter') {
      for (let i = 0; i < 20; i++) {
        const gx = (0.14 + Math.abs(Math.sin(i * 19.7)) * 0.74) * length;
        const gy = Math.sin(i * 13.1) * (Math.min(wl, wr) * 0.72);
        const gr = i % 3 === 0 ? 1.8 : 1.0;
        ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.92)' : 'rgba(246,223,168,0.88)';
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 6. Wet studio softbox reflection ribbon (matches Image A glossy 3D polish!)
    if (cfg.finish !== 'Matte') {
      ctx.save();
      ctx.filter = 'blur(1.6px)';
      ctx.fillStyle =
        cfg.finish === 'Chrome' || cfg.finish === 'Metallic'
          ? 'rgba(255,255,255,0.78)'
          : 'rgba(255,255,255,0.62)';
      const hy = nail.hand === 'top' ? -wl * 0.34 : wl * 0.30;
      ctx.beginPath();
      ctx.ellipse(length * 0.42, hy, length * 0.27, Math.min(wl, wr) * 0.14, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      // Razor sharp specular core
      const hy2 = nail.hand === 'top' ? -wl * 0.34 : wl * 0.30;
      ctx.fillStyle = 'rgba(255,255,255,0.84)';
      ctx.beginPath();
      ctx.ellipse(length * 0.42, hy2, length * 0.20, Math.min(wl, wr) * 0.06, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 7. Grounding cuticle contact shadow
    const cutGrad = ctx.createLinearGradient(0, 0, length * 0.24, 0);
    cutGrad.addColorStop(0, 'rgba(10,5,10,0.48)');
    cutGrad.addColorStop(0.45, 'rgba(16,10,16,0.18)');
    cutGrad.addColorStop(1, 'rgba(16,10,16,0)');
    ctx.fillStyle = cutGrad;
    ctx.fillRect(-6, -wl * 1.45, length * 0.28, (wl + wr) * 1.45);

    // 8. Shaded 3D pearls / rhinestones when turned on
    if (cfg.hasRhinestones || cfg.artStyle === 'Rhinestones') {
      const stones: Array<[number, number, number]> = [
        [length * 0.24, 0, 4.8],
        [length * 0.34, -wl * 0.34, 3.2],
        [length * 0.34, wr * 0.34, 3.2],
      ];
      for (const [sx, sy, sr] of stones) {
        ctx.fillStyle = 'rgba(8,4,10,0.52)';
        ctx.beginPath();
        ctx.arc(sx + 0.8, sy + 0.8, sr, 0, Math.PI * 2);
        ctx.fill();

        const pGrad = ctx.createRadialGradient(sx - sr * 0.3, sy - sr * 0.3, 0.2, sx, sy, sr);
        pGrad.addColorStop(0, '#FFFFFF');
        pGrad.addColorStop(0.4, '#FAF3EB');
        pGrad.addColorStop(0.8, '#DCCAC0');
        pGrad.addColorStop(1, '#9E8779');
        ctx.fillStyle = pGrad;
        ctx.beginPath();
        ctx.arc(sx, sy, sr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    ctx.restore(); // exit local nail frame
    ctx.restore(); // exit nail clip

    // Crisp micro top-coat edge bevel around the active sculpted shape
    ctx.save();
    traceHeroNailPath(ctx, nail, -0.4, cfg.shape, cfg.length);
    ctx.strokeStyle = 'rgba(12,7,14,0.34)';
    ctx.lineWidth = 1.0;
    ctx.stroke();
    ctx.restore();
  }

  // Interactive hover / selected golden outline matching the sculpted shape!
  if (options?.showHighlights) {
    for (const nail of HERO_NAIL_MASKS) {
      const isSelected = options.selectedFinger === nail.finger;
      const isHovered = options.hoveredFinger === nail.finger;
      if (!isSelected && !isHovered) continue;
      const cfg = fingers[nail.finger];
      ctx.save();
      traceHeroNailPath(ctx, nail, -1.2, cfg.shape, cfg.length);
      ctx.strokeStyle = isSelected ? 'rgba(214,180,114,0.96)' : 'rgba(247,220,229,0.78)';
      ctx.lineWidth = isSelected ? 3.2 : 2.0;
      ctx.shadowColor = isSelected ? 'rgba(214,180,114,0.65)' : 'transparent';
      ctx.shadowBlur = isSelected ? 8 : 0;
      ctx.stroke();
      ctx.restore();
    }
  }

  if (options?.watermark) {
    ctx.fillStyle = 'rgba(250, 245, 240, 0.65)';
    ctx.font = '500 16px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(
      'NailBoss AI Design Studio · Developed by Shepherd Zisper Phiri',
      HERO_HAND_WIDTH - 24,
      HERO_HAND_HEIGHT - 24
    );
  }
}

export async function renderHeroHandToPngDataUrl(
  fingers: Record<FingerKey, FingerNailConfig>,
  handTone: HandToneId
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = HERO_HAND_WIDTH;
      canvas.height = HERO_HAND_HEIGHT;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve('');
        return;
      }
      renderHeroHandToCanvas(ctx, img, fingers, handTone, { watermark: true });
      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve('');
    img.src = HERO_HAND_IMAGE_URL;
  });
}
