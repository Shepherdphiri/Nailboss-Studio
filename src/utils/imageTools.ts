import type { FingerKey, FingerNailConfig, NailLength, NailShape } from '../types/nail.ts';
import { FINGERS } from '../data/catalog.ts';

export const ALLOWED_UPLOAD_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export function isMobileCameraDevice(): boolean {
  if (typeof window === 'undefined') return false;
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const mobileUa = /Android|webOS|iPhone|iPad|iPod|BlackBerry|IEMobile|Opera Mini/i.test(ua);
  const coarsePointer = window.matchMedia?.('(pointer: coarse)').matches ?? false;
  const narrowScreen = window.innerWidth < 900;
  return mobileUa || (coarsePointer && narrowScreen);
}

export interface ValidatedImageResult {
  ok: boolean;
  dataUrl?: string;
  error?: string;
}

export function readAndValidateImageFile(file: File): Promise<ValidatedImageResult> {
  return new Promise((resolve) => {
    if (!ALLOWED_UPLOAD_TYPES.includes(file.type)) {
      resolve({
        ok: false,
        error: 'Please choose a JPG, PNG, or WEBP image file.',
      });
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      resolve({
        ok: false,
        error: 'Image size must be 10 MB or smaller.',
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string' && reader.result.startsWith('data:image/')) {
        resolve({ ok: true, dataUrl: reader.result });
      } else {
        resolve({ ok: false, error: 'Could not read that image file. Please try another.' });
      }
    };
    reader.onerror = () => {
      resolve({ ok: false, error: 'Failed to load image file.' });
    };
    reader.readAsDataURL(file);
  });
}

export function downloadDataUrl(url: string, filename: string): void {
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export async function shareDesignInfo(title: string, description: string): Promise<string> {
  const text = `${title} — ${description} (Created with NailBoss AI Design Studio)`;
  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title, text });
      return 'Shared design details.';
    } catch {
      // User dismissed or share unavailable
    }
  }
  if (typeof navigator !== 'undefined' && navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return 'Design details copied to clipboard.';
    } catch {
      return 'Ready to share — copy the prompt to send it to your friends.';
    }
  }
  return 'Ready to share.';
}

function getLengthFactor(length: NailLength): number {
  switch (length) {
    case 'Extra Short':
      return 0.72;
    case 'Short':
      return 0.85;
    case 'Medium':
      return 1.0;
    case 'Long':
      return 1.18;
    case 'Extra Long':
      return 1.34;
  }
}

function getExtensionFactor(length: NailLength): number {
  switch (length) {
    case 'Extra Short':
      return 0.02;
    case 'Short':
      return 0.22;
    case 'Medium':
      return 0.50;
    case 'Long':
      return 0.82;
    case 'Extra Long':
      return 1.15;
  }
}

export function drawNailPathOnCanvas(
  ctx: CanvasRenderingContext2D,
  shape: NailShape,
  w: number,
  h: number,
  bedRatio = 0.65
): void {
  const hw = w / 2;
  const clampedBed = Math.max(0.42, Math.min(1.0, bedRatio));
  const bedH = h * clampedBed;
  const cuticleCornerY = h - Math.min(h * 0.26, Math.max(h * 0.14, bedH * 0.28));
  const cuticleCtrlY = cuticleCornerY + (h - cuticleCornerY) * 0.72;
  const bedCoverage = shape === 'Almond' || shape === 'Coffin' || shape === 'Stiletto' ? 0.90 : 0.80;
  const taperY = Math.max(h * 0.08, h - bedH * (clampedBed > 0.78 ? 0.76 : bedCoverage));
  const span = Math.max(h * 0.08, taperY);

  ctx.beginPath();
  // Bottom cuticle curve sits at y = h, tip points upward toward y = 0, full sidewall width (-hw..+hw) over natural bed
  switch (shape) {
    case 'Almond': {
      const shoulder = clampedBed > 0.85 ? 0.48 : clampedBed > 0.68 ? 0.40 : 0.32;
      ctx.moveTo(-hw, cuticleCornerY);
      ctx.lineTo(-hw, taperY);
      ctx.bezierCurveTo(-hw, taperY - span * 0.44, -hw * shoulder, h * 0.01, 0, 0);
      ctx.bezierCurveTo(hw * shoulder, h * 0.01, hw, taperY - span * 0.44, hw, taperY);
      break;
    }
    case 'Stiletto': {
      const sY = clampedBed > 0.82 ? Math.max(h * 0.13, taperY - span * 0.22) : taperY;
      ctx.moveTo(-hw, cuticleCornerY);
      ctx.lineTo(-hw, sY);
      ctx.bezierCurveTo(-hw * 0.96, sY * 0.60, -hw * 0.28, sY * 0.28, -hw * 0.04, h * 0.01);
      ctx.quadraticCurveTo(0, 0, hw * 0.04, h * 0.01);
      ctx.bezierCurveTo(hw * 0.28, sY * 0.28, hw * 0.96, sY * 0.60, hw, sY);
      break;
    }
    case 'Coffin': {
      const flatHalf = clampedBed > 0.85 ? 0.56 : clampedBed > 0.68 ? 0.46 : 0.38;
      ctx.moveTo(-hw, cuticleCornerY);
      ctx.lineTo(-hw, taperY);
      ctx.lineTo(-hw * flatHalf, h * 0.02);
      ctx.quadraticCurveTo(-hw * (flatHalf - 0.02), 0, -hw * (flatHalf - 0.08), 0);
      ctx.lineTo(hw * (flatHalf - 0.08), 0);
      ctx.quadraticCurveTo(hw * (flatHalf - 0.02), 0, hw * flatHalf, h * 0.02);
      ctx.lineTo(hw, taperY);
      break;
    }
    case 'Square':
      ctx.moveTo(-hw, cuticleCornerY);
      ctx.lineTo(-hw, h * 0.04);
      ctx.quadraticCurveTo(-hw, 0, -hw * 0.80, 0);
      ctx.lineTo(hw * 0.80, 0);
      ctx.quadraticCurveTo(hw, 0, hw, h * 0.04);
      break;
    case 'Squoval':
      ctx.moveTo(-hw, cuticleCornerY);
      ctx.lineTo(-hw, h * 0.13);
      ctx.quadraticCurveTo(-hw * 0.96, 0, -hw * 0.48, 0);
      ctx.lineTo(hw * 0.48, 0);
      ctx.quadraticCurveTo(hw * 0.96, 0, hw, h * 0.13);
      break;
    case 'Round':
      ctx.moveTo(-hw, cuticleCornerY);
      ctx.lineTo(-hw, taperY);
      ctx.bezierCurveTo(-hw, taperY - span * 0.72, -hw * 0.64, 0, 0, 0);
      ctx.bezierCurveTo(hw * 0.64, 0, hw, taperY - span * 0.72, hw, taperY);
      break;
    case 'Oval':
    default:
      ctx.moveTo(-hw, cuticleCornerY);
      ctx.lineTo(-hw, taperY);
      ctx.bezierCurveTo(-hw, taperY - span * 0.60, -hw * 0.56, 0, 0, 0);
      ctx.bezierCurveTo(hw * 0.56, 0, hw, taperY - span * 0.60, hw, taperY);
      break;
  }
  ctx.lineTo(hw, cuticleCornerY);
  ctx.bezierCurveTo(hw, cuticleCtrlY, hw * 0.64, h, 0, h);
  ctx.bezierCurveTo(-hw * 0.64, h, -hw, cuticleCtrlY, -hw, cuticleCornerY);
  ctx.closePath();
}

export function renderNailSetToPngDataUrl(
  title: string,
  fingers: Record<FingerKey, FingerNailConfig>
): string {
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 900;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';

  // Warm cream editorial studio backdrop
  const bgGrad = ctx.createLinearGradient(0, 0, 1200, 900);
  bgGrad.addColorStop(0, '#FFF9F5');
  bgGrad.addColorStop(0.5, '#FBF0EE');
  bgGrad.addColorStop(1, '#F7DCE5');
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, 1200, 900);

  // Subtle decorative card plate
  ctx.fillStyle = 'rgba(255,255,255,0.72)';
  ctx.beginPath();
  ctx.roundRect(70, 70, 1060, 760, 32);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,168,106,0.28)';
  ctx.lineWidth = 2;
  ctx.stroke();

  // Title text
  ctx.fillStyle = '#29242A';
  ctx.font = '600 44px "Cormorant Garamond", Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(title || 'Custom Nail Set', 600, 155);

  ctx.fillStyle = '#7C717E';
  ctx.font = '500 18px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('NailBoss AI Design Studio', 600, 192);

  // Draw five individual nails
  const positions = [
    { key: 'thumb' as FingerKey, x: 220, y: 310, w: 118, baseH: 220 },
    { key: 'index' as FingerKey, x: 410, y: 270, w: 100, baseH: 245 },
    { key: 'middle' as FingerKey, x: 600, y: 250, w: 106, baseH: 265 },
    { key: 'ring' as FingerKey, x: 790, y: 272, w: 98, baseH: 242 },
    { key: 'pinky' as FingerKey, x: 970, y: 325, w: 80, baseH: 205 },
  ];

  for (const p of positions) {
    const cfg = fingers[p.key];
    const h = p.baseH * getLengthFactor(cfg.length);
    const topY = p.y + (p.baseH - h) * 0.7;

    ctx.save();
    ctx.translate(p.x, topY);

    // Soft drop shadow
    ctx.save();
    ctx.shadowColor = 'rgba(41, 36, 42, 0.16)';
    ctx.shadowBlur = 24;
    ctx.shadowOffsetY = 14;
    drawNailPathOnCanvas(ctx, cfg.shape, p.w, h);
    ctx.fillStyle = cfg.baseColor;
    ctx.fill();
    ctx.restore();

    // Clip to nail silhouette
    drawNailPathOnCanvas(ctx, cfg.shape, p.w, h);
    ctx.clip();

    // Base fill / Ombré / Finish
    if (cfg.artStyle === 'Ombré') {
      const g = ctx.createLinearGradient(0, 0, 0, h);
      g.addColorStop(0, cfg.tipColor);
      g.addColorStop(0.55, cfg.baseColor);
      g.addColorStop(1, cfg.baseColor);
      ctx.fillStyle = g;
      ctx.fillRect(-p.w, 0, p.w * 2, h);
    } else {
      ctx.fillStyle = cfg.baseColor;
      ctx.fillRect(-p.w, 0, p.w * 2, h);
    }

    // French Tip
    if (cfg.hasFrenchTip || cfg.artStyle === 'French Tips') {
      ctx.fillStyle = cfg.tipColor;
      ctx.beginPath();
      ctx.ellipse(0, h * 0.04, p.w * 0.75, h * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Nail art motif accents
    if (cfg.artStyle === 'Geometric') {
      ctx.strokeStyle = cfg.tipColor;
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(-p.w * 0.5, h * 0.45);
      ctx.lineTo(p.w * 0.5, h * 0.28);
      ctx.stroke();
    } else if (cfg.artStyle === 'Abstract' || cfg.artStyle === 'Marble') {
      ctx.strokeStyle = cfg.tipColor;
      ctx.globalAlpha = 0.65;
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.moveTo(-p.w * 0.45, h * 0.75);
      ctx.bezierCurveTo(-p.w * 0.1, h * 0.4, p.w * 0.2, h * 0.55, p.w * 0.45, h * 0.18);
      ctx.stroke();
      ctx.globalAlpha = 1;
    } else if (cfg.artStyle === 'Floral') {
      const fx = 0;
      const fy = h * 0.46;
      ctx.fillStyle = '#FFFFFF';
      for (let i = 0; i < 5; i++) {
        const angle = (i * Math.PI * 2) / 5;
        ctx.beginPath();
        ctx.arc(fx + Math.cos(angle) * 10, fy + Math.sin(angle) * 10, 6, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#C9A86A';
      ctx.beginPath();
      ctx.arc(fx, fy, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (cfg.artStyle === 'Animal Print') {
      ctx.fillStyle = '#3B2318';
      ctx.globalAlpha = 0.72;
      const spots = [
        [-14, h * 0.35, 10],
        [15, h * 0.48, 8],
        [-8, h * 0.64, 11],
        [10, h * 0.24, 7],
      ];
      for (const [sx, sy, sr] of spots) {
        ctx.beginPath();
        ctx.ellipse(sx, sy, sr, sr * 0.75, 0.4, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    // Glitter speckles
    if (cfg.hasGlitter || cfg.finish === 'Glitter') {
      ctx.fillStyle = 'rgba(255, 250, 235, 0.85)';
      for (let i = 0; i < 24; i++) {
        const gx = Math.sin(i * 17.3) * (p.w * 0.38);
        const gy = (Math.abs(Math.cos(i * 9.7)) * 0.85 + 0.05) * h;
        const gr = (i % 3) * 1.1 + 1.2;
        ctx.beginPath();
        ctx.arc(gx, gy, gr, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Finish sheen overlay
    if (cfg.finish === 'Cat Eye') {
      const cat = ctx.createLinearGradient(-p.w * 0.5, 0, p.w * 0.5, h);
      cat.addColorStop(0.2, 'rgba(255,255,255,0)');
      cat.addColorStop(0.5, 'rgba(255,235,240,0.62)');
      cat.addColorStop(0.8, 'rgba(255,255,255,0)');
      ctx.fillStyle = cat;
      ctx.fillRect(-p.w, 0, p.w * 2, h);
    } else if (cfg.finish === 'Chrome' || cfg.finish === 'Metallic') {
      const chr = ctx.createLinearGradient(-p.w * 0.5, 0, p.w * 0.5, 0);
      chr.addColorStop(0, 'rgba(0,0,0,0.16)');
      chr.addColorStop(0.32, 'rgba(255,255,255,0.58)');
      chr.addColorStop(0.55, 'rgba(255,255,255,0.1)');
      chr.addColorStop(0.85, 'rgba(255,255,255,0.34)');
      chr.addColorStop(1, 'rgba(0,0,0,0.18)');
      ctx.fillStyle = chr;
      ctx.fillRect(-p.w, 0, p.w * 2, h);
    } else if (cfg.finish === 'Velvet') {
      const vel = ctx.createRadialGradient(0, h * 0.45, 4, 0, h * 0.45, p.w * 0.8);
      vel.addColorStop(0, 'rgba(255,255,255,0.32)');
      vel.addColorStop(1, 'rgba(0,0,0,0.14)');
      ctx.fillStyle = vel;
      ctx.fillRect(-p.w, 0, p.w * 2, h);
    } else if (cfg.finish === 'Glossy') {
      ctx.fillStyle = 'rgba(255,255,255,0.42)';
      ctx.beginPath();
      ctx.ellipse(-p.w * 0.22, h * 0.36, p.w * 0.09, h * 0.24, -0.06, 0, Math.PI * 2);
      ctx.fill();
    }

    // Rhinestone pearls
    if (cfg.hasRhinestones || cfg.artStyle === 'Rhinestones' || cfg.artStyle === '3D Art') {
      const stones = [
        [0, h * 0.72, 6],
        [-11, h * 0.67, 4],
        [11, h * 0.67, 4],
      ];
      for (const [rx, ry, rr] of stones) {
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(rx, ry, rr, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#C9A86A';
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    ctx.restore();

    // Label below nail
    ctx.fillStyle = '#29242A';
    ctx.font = '600 18px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    const labelMeta = FINGERS.find((f) => f.key === p.key);
    ctx.fillText(labelMeta?.label ?? p.key, p.x, 690);

    ctx.fillStyle = '#7C717E';
    ctx.font = '400 13px "Plus Jakarta Sans", sans-serif';
    ctx.fillText(`${cfg.shape} · ${cfg.finish}`, p.x, 714);
  }

  ctx.fillStyle = '#9A8E9D';
  ctx.font = '400 14px "Plus Jakarta Sans", sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('Developed by Shepherd Zisper Phiri', 600, 795);

  return canvas.toDataURL('image/png');
}

function parseHexColor(hex: string): [number, number, number] {
  const clean = hex.replace('#', '').trim();
  if (clean.length === 3) {
    return [
      parseInt(clean[0] + clean[0], 16) || 180,
      parseInt(clean[1] + clean[1], 16) || 150,
      parseInt(clean[2] + clean[2], 16) || 155,
    ];
  }
  if (clean.length === 6) {
    return [
      parseInt(clean.slice(0, 2), 16) || 180,
      parseInt(clean.slice(2, 4), 16) || 150,
      parseInt(clean.slice(4, 6), 16) || 155,
    ];
  }
  return [180, 150, 155];
}

function rgbToHexColor(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

function mixHexColor(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = parseHexColor(hexA);
  const [r2, g2, b2] = parseHexColor(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHexColor(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function isDarkHex(hex: string): boolean {
  const [r, g, b] = parseHexColor(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255 < 0.42;
}

export async function renderRealHandNailSetToPngDataUrl(
  hand: import('../types/nail.ts').HandToneOption,
  fingers: Record<FingerKey, FingerNailConfig>
): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = 1200;
      canvas.height = 896;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve('');
        return;
      }

      ctx.fillStyle = '#120F14';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

      for (const { key } of FINGERS) {
        const cfg = fingers[key];
        const anchor = hand.anchors[key];
        const w = ((anchor.width * 1.05) / 100) * canvas.width;
        const ext = getExtensionFactor(cfg.length);
        const h = ((anchor.bedLen * (1.04 + ext)) / 100) * canvas.height;
        const bedRatio = Math.min(1, anchor.bedLen / (anchor.bedLen * (1.04 + ext)));

        const cx = (anchor.cx / 100) * canvas.width;
        const cuticleY = (anchor.cuticleY / 100) * canvas.height;
        const dark = isDarkHex(cfg.baseColor);
        const baseShadow = mixHexColor(cfg.baseColor, '#120A12', dark ? 0.58 : 0.40);
        const baseDeepEdge = mixHexColor(cfg.baseColor, '#0D070E', dark ? 0.72 : 0.50);
        const baseCrown = mixHexColor(cfg.baseColor, '#FFF8F4', dark ? 0.24 : 0.34);
        const baseWarmBounce = mixHexColor(cfg.baseColor, '#F4DFD4', dark ? 0.14 : 0.18);
        const tipDark = mixHexColor(cfg.tipColor, '#261812', 0.42);
        const tipLight = mixHexColor(cfg.tipColor, '#FFFDF7', 0.52);
        const catShimmer = dark
          ? mixHexColor(cfg.baseColor, '#F8DCE6', 0.66)
          : mixHexColor(cfg.baseColor, '#FFFFFF', 0.78);
        const catCore = dark ? mixHexColor(cfg.baseColor, '#FFF7FA', 0.88) : '#FFFFFF';

        ctx.save();
        ctx.translate(cx, cuticleY);
        ctx.rotate((anchor.rot * Math.PI) / 180);
        // Anchor cuticle (y = h) right at the real cuticle fold
        ctx.translate(0, -h);

        // Soft drop shadow for realistic sculpted gel depth
        ctx.save();
        ctx.shadowColor = 'rgba(0, 0, 0, 0.44)';
        ctx.shadowBlur = 7;
        ctx.shadowOffsetY = 3;
        drawNailPathOnCanvas(ctx, cfg.shape, w, h, bedRatio);
        ctx.fillStyle = cfg.baseColor;
        ctx.fill();
        ctx.restore();

        // Clip to nail silhouette
        drawNailPathOnCanvas(ctx, cfg.shape, w, h, bedRatio);
        ctx.clip();

        // 1. Opaque sculpted base gel coat
        if (cfg.artStyle === 'Ombré') {
          const g = ctx.createLinearGradient(0, 0, 0, h);
          g.addColorStop(0, cfg.tipColor);
          g.addColorStop(0.32, mixHexColor(cfg.tipColor, cfg.baseColor, 0.36));
          g.addColorStop(0.64, mixHexColor(cfg.tipColor, cfg.baseColor, 0.84));
          g.addColorStop(1, cfg.baseColor);
          ctx.fillStyle = g;
          ctx.fillRect(-w, 0, w * 2, h);

          // Soft airbrushed aura bloom
          const aura = ctx.createRadialGradient(0, h * 0.46, 0, 0, h * 0.46, w * 0.62);
          aura.addColorStop(0, cfg.tipColor);
          aura.addColorStop(1, 'rgba(255,255,255,0)');
          ctx.globalAlpha = 0.55;
          ctx.fillStyle = aura;
          ctx.fillRect(-w, 0, w * 2, h);
          ctx.globalAlpha = 1;
        } else {
          const bodyGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
          bodyGrad.addColorStop(0, baseDeepEdge);
          bodyGrad.addColorStop(0.11, baseShadow);
          bodyGrad.addColorStop(0.28, cfg.baseColor);
          bodyGrad.addColorStop(0.44, baseCrown);
          bodyGrad.addColorStop(0.62, cfg.baseColor);
          bodyGrad.addColorStop(0.86, baseWarmBounce);
          bodyGrad.addColorStop(0.96, baseShadow);
          bodyGrad.addColorStop(1, baseDeepEdge);
          ctx.fillStyle = bodyGrad;
          ctx.fillRect(-w, 0, w * 2, h);
        }

        // 2. Apex dome & cylindrical C-curve shading
        const apexGrad = ctx.createRadialGradient(-w * 0.08, h * 0.38, 1, -w * 0.08, h * 0.38, w * 0.9);
        apexGrad.addColorStop(0, 'rgba(255,255,255,0.22)');
        apexGrad.addColorStop(0.55, 'rgba(255,255,255,0.03)');
        apexGrad.addColorStop(1, 'rgba(12,7,14,0.14)');
        ctx.fillStyle = apexGrad;
        ctx.fillRect(-w, 0, w * 2, h);

        const sideGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
        sideGrad.addColorStop(0, 'rgba(12,7,14,0.48)');
        sideGrad.addColorStop(0.14, 'rgba(12,7,14,0.16)');
        sideGrad.addColorStop(0.32, 'rgba(255,250,246,0.10)');
        sideGrad.addColorStop(0.78, 'rgba(255,236,226,0.08)');
        sideGrad.addColorStop(1, 'rgba(12,7,14,0.48)');
        ctx.fillStyle = sideGrad;
        ctx.fillRect(-w, 0, w * 2, h);

        // Tip metallic/sculpted gradient reusable for French tips & foil lines
        const tipGrad = ctx.createLinearGradient(-w / 2, 0, w / 2, h * 0.25);
        tipGrad.addColorStop(0, tipDark);
        tipGrad.addColorStop(0.24, cfg.tipColor);
        tipGrad.addColorStop(0.45, tipLight);
        tipGrad.addColorStop(0.78, cfg.tipColor);
        tipGrad.addColorStop(1, tipDark);

        // 3. Classic salon French tip U-curve smile line
        if (cfg.hasFrenchTip || cfg.artStyle === 'French Tips') {
          const frenchCenterY = h * Math.max(0.12, Math.min(0.27, 0.12 + (1 - bedRatio) * 0.24));
          const smileDepth =
            cfg.shape === 'Square' || cfg.shape === 'Squoval'
              ? h * 0.08
              : cfg.shape === 'Coffin'
              ? h * 0.10
              : h * (0.13 + (1 - bedRatio) * 0.09);
          const tipSideY = frenchCenterY + smileDepth;
          const tipCtrlY = Math.max(h * 0.02, frenchCenterY - smileDepth * 0.45);
          ctx.fillStyle = tipGrad;
          ctx.beginPath();
          ctx.moveTo(-w, -2);
          ctx.lineTo(w, -2);
          ctx.lineTo(w, tipSideY);
          ctx.quadraticCurveTo(0, tipCtrlY, -w, tipSideY);
          ctx.closePath();
          ctx.fill();

          ctx.strokeStyle = 'rgba(255,252,245,0.42)';
          ctx.lineWidth = Math.max(0.8, w * 0.014);
          ctx.beginPath();
          ctx.moveTo(-w * 0.6, tipSideY);
          ctx.quadraticCurveTo(0, tipCtrlY, w * 0.6, tipSideY);
          ctx.stroke();
        }

        // 4. Nail art styles
        if (cfg.artStyle === 'Geometric') {
          ctx.strokeStyle = tipGrad;
          ctx.lineWidth = Math.max(1.5, w * 0.03);
          ctx.beginPath();
          ctx.moveTo(-w * 0.52, h * 0.49);
          ctx.lineTo(w * 0.52, h * 0.29);
          ctx.stroke();
        } else if (cfg.artStyle === 'Abstract' || cfg.artStyle === 'Marble') {
          ctx.strokeStyle = tipGrad;
          ctx.globalAlpha = 0.85;
          ctx.lineWidth = Math.max(1.2, w * 0.024);
          ctx.beginPath();
          ctx.moveTo(-w * 0.44, h * 0.82);
          ctx.bezierCurveTo(-w * 0.1, h * 0.48, w * 0.2, h * 0.62, w * 0.44, h * 0.20);
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else if (cfg.artStyle === 'Floral') {
          const fx = 0;
          const fy = h * 0.52;
          ctx.fillStyle = '#FFFBF7';
          for (let i = 0; i < 5; i++) {
            const angle = (i * Math.PI * 2) / 5;
            ctx.beginPath();
            ctx.arc(fx + Math.cos(angle) * w * 0.11, fy + Math.sin(angle) * w * 0.11, w * 0.06, 0, Math.PI * 2);
            ctx.fill();
          }
          ctx.fillStyle = tipGrad;
          ctx.beginPath();
          ctx.arc(fx, fy, w * 0.05, 0, Math.PI * 2);
          ctx.fill();
        } else if (cfg.artStyle === 'Animal Print') {
          for (const [sx, sy, sr] of [
            [-0.18, 0.34, 0.11],
            [0.18, 0.44, 0.10],
            [-0.12, 0.64, 0.12],
            [0.16, 0.76, 0.09],
          ]) {
            ctx.fillStyle = 'rgba(184,107,47,0.46)';
            ctx.beginPath();
            ctx.ellipse(w * sx, h * sy, w * (sr + 0.03), w * (sr + 0.03) * 0.72, 0.4, 0, Math.PI * 2);
            ctx.fill();
            ctx.fillStyle = 'rgba(43,21,11,0.86)';
            ctx.beginPath();
            ctx.ellipse(w * sx, h * sy, w * sr, w * sr * 0.72, 0.4, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // 5. Finish optical layer
        const isGlossy =
          cfg.finish === 'Glossy' ||
          cfg.finish === 'Cat Eye' ||
          cfg.finish === 'Glitter' ||
          cfg.finish === 'Chrome' ||
          cfg.finish === 'Metallic';

        if (cfg.finish === 'Chrome' || cfg.finish === 'Metallic') {
          const chr = ctx.createLinearGradient(-w * 0.5, h * 0.06, w * 0.5, h * 0.18);
          chr.addColorStop(0, 'rgba(16,10,18,0.52)');
          chr.addColorStop(0.22, 'rgba(255,250,246,0.28)');
          chr.addColorStop(0.35, 'rgba(255,255,255,0.86)');
          chr.addColorStop(0.49, 'rgba(40,26,38,0.34)');
          chr.addColorStop(0.69, 'rgba(255,244,238,0.62)');
          chr.addColorStop(1, 'rgba(16,10,18,0.52)');
          ctx.fillStyle = chr;
          ctx.fillRect(-w, 0, w * 2, h);
        } else if (cfg.finish === 'Cat Eye') {
          const catVig = ctx.createRadialGradient(0, h * 0.48, 2, 0, h * 0.48, w * 0.92);
          catVig.addColorStop(0, 'rgba(255,235,244,0.16)');
          catVig.addColorStop(1, 'rgba(8,4,10,0.54)');
          ctx.fillStyle = catVig;
          ctx.fillRect(-w, 0, w * 2, h);

          const catBeam = ctx.createLinearGradient(-w * 0.44, h * 0.06, w * 0.44, h * 0.90);
          catBeam.addColorStop(0.14, 'rgba(255,255,255,0)');
          catBeam.addColorStop(0.42, catShimmer);
          catBeam.addColorStop(0.50, catCore);
          catBeam.addColorStop(0.58, catShimmer);
          catBeam.addColorStop(0.86, 'rgba(255,255,255,0)');
          ctx.globalAlpha = 0.88;
          ctx.fillStyle = catBeam;
          ctx.fillRect(-w, 0, w * 2, h);
          ctx.globalAlpha = 1;
        } else if (cfg.finish === 'Velvet') {
          const vel = ctx.createRadialGradient(-w * 0.04, h * 0.40, 2, 0, h * 0.42, w * 0.88);
          vel.addColorStop(0, catShimmer);
          vel.addColorStop(0.48, 'rgba(255,235,242,0.16)');
          vel.addColorStop(1, 'rgba(10,6,12,0.44)');
          ctx.globalAlpha = 0.85;
          ctx.fillStyle = vel;
          ctx.fillRect(-w, 0, w * 2, h);
          ctx.globalAlpha = 1;
        } else if (cfg.finish === 'Matte') {
          const matte = ctx.createRadialGradient(-w * 0.04, h * 0.36, 2, 0, h * 0.42, w * 0.9);
          matte.addColorStop(0, 'rgba(255,250,246,0.20)');
          matte.addColorStop(1, 'rgba(14,10,16,0.24)');
          ctx.fillStyle = matte;
          ctx.fillRect(-w, 0, w * 2, h);
        }

        // 6. Wet studio softbox reflection ribbon
        if (isGlossy) {
          ctx.save();
          ctx.filter = 'blur(1.4px)';
          ctx.fillStyle = 'rgba(255,255,255,0.68)';
          ctx.beginPath();
          ctx.moveTo(-w * 0.28, h * 0.76);
          ctx.bezierCurveTo(-w * 0.33, h * 0.54, -w * 0.32, h * 0.28, -w * 0.22, h * 0.12);
          ctx.bezierCurveTo(-w * 0.18, h * 0.10, -w * 0.14, h * 0.12, -w * 0.16, h * 0.15);
          ctx.bezierCurveTo(-w * 0.24, h * 0.30, -w * 0.25, h * 0.54, -w * 0.22, h * 0.75);
          ctx.closePath();
          ctx.fill();
          ctx.restore();

          // Sharp core specular highlight
          ctx.fillStyle = 'rgba(255,255,255,0.88)';
          ctx.beginPath();
          ctx.moveTo(-w * 0.26, h * 0.70);
          ctx.bezierCurveTo(-w * 0.29, h * 0.52, -w * 0.28, h * 0.30, -w * 0.21, h * 0.16);
          ctx.lineTo(-w * 0.18, h * 0.17);
          ctx.bezierCurveTo(-w * 0.24, h * 0.31, -w * 0.25, h * 0.52, -w * 0.23, h * 0.69);
          ctx.closePath();
          ctx.fill();
        }

        if (cfg.hasGlitter || cfg.finish === 'Glitter') {
          ctx.fillStyle = 'rgba(255, 252, 240, 0.90)';
          for (let i = 0; i < 18; i++) {
            const gx = Math.sin(i * 17.3) * (w * 0.36);
            const gy = (Math.abs(Math.cos(i * 9.7)) * 0.8 + 0.08) * h;
            ctx.beginPath();
            ctx.arc(gx, gy, Math.max(0.8, (i % 2) * 0.6 + 0.8), 0, Math.PI * 2);
            ctx.fill();
          }
        }

        // Soft cuticle fold grounding shadow
        const cutGrad = ctx.createLinearGradient(0, h, 0, h * 0.72);
        cutGrad.addColorStop(0, 'rgba(10,5,10,0.52)');
        cutGrad.addColorStop(0.4, 'rgba(18,10,16,0.22)');
        cutGrad.addColorStop(1, 'rgba(18,10,16,0)');
        ctx.fillStyle = cutGrad;
        ctx.fillRect(-w, h * 0.72, w * 2, h * 0.30);

        // Shaded 3D pearls / rhinestones with contact shadows & catchlights
        if (cfg.hasRhinestones || cfg.artStyle === 'Rhinestones' || cfg.artStyle === '3D Art') {
          const stones = [
            [0, h * 0.81, w * 0.058],
            [-w * 0.125, h * 0.77, w * 0.036],
            [w * 0.125, h * 0.77, w * 0.036],
          ];
          for (const [rx, ry, rr] of stones) {
            ctx.fillStyle = 'rgba(8,4,10,0.52)';
            ctx.beginPath();
            ctx.ellipse(rx + 0.6, ry + rr * 0.45, rr * 0.98, rr * 0.72, 0, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = tipGrad;
            ctx.beginPath();
            ctx.arc(rx, ry, rr + 0.6, 0, Math.PI * 2);
            ctx.fill();

            const pGrad = ctx.createRadialGradient(rx - rr * 0.3, ry - rr * 0.3, 0.2, rx, ry, rr);
            pGrad.addColorStop(0, '#FFFFFF');
            pGrad.addColorStop(0.38, '#FAF3EB');
            pGrad.addColorStop(0.76, '#DFCFC2');
            pGrad.addColorStop(1, '#A99282');
            ctx.fillStyle = pGrad;
            ctx.beginPath();
            ctx.arc(rx, ry, rr - 0.15, 0, Math.PI * 2);
            ctx.fill();

            ctx.fillStyle = '#FFFFFF';
            ctx.beginPath();
            ctx.arc(rx - rr * 0.3, ry - rr * 0.3, rr * 0.26, 0, Math.PI * 2);
            ctx.fill();
          }
        }

        ctx.restore();

        // Delicate bevel rim
        ctx.save();
        ctx.translate(cx, cuticleY);
        ctx.rotate((anchor.rot * Math.PI) / 180);
        ctx.translate(0, -h);
        drawNailPathOnCanvas(ctx, cfg.shape, w, h, bedRatio);
        ctx.strokeStyle = 'rgba(12,7,14,0.34)';
        ctx.lineWidth = 0.9;
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = 'rgba(250, 245, 240, 0.65)';
      ctx.font = '500 15px "Plus Jakarta Sans", sans-serif';
      ctx.textAlign = 'right';
      ctx.fillText('NailBoss AI Design Studio · Developed by Shepherd Zisper Phiri', 1164, 868);

      resolve(canvas.toDataURL('image/png'));
    };
    img.onerror = () => resolve(renderNailSetToPngDataUrl('Custom Nail Set', fingers));
    img.src = hand.imageUrl;
  });
}
