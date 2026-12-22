import React, { useId } from 'react';
import type { FingerKey, FingerNailConfig, NailLength, NailShape } from '../types/nail.ts';
import { FINGERS } from '../data/catalog.ts';

export function getLengthExtensionFactor(length: NailLength): number {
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

export function getNailSvgPath(shape: NailShape, bedRatio = 0.65): string {
  // Normalized within viewBox 0 0 100 180 where cuticle apex sits at y=176 and free-edge tip apex sits at y=4.
  // The nail spans FULL width x=0..100 across the real nail bed so bare nail sidewalls/corners never peek out.
  const CUTICLE_Y = 176;
  const TIP_Y = 4;
  const H = CUTICLE_Y - TIP_Y;
  const clampedBed = Math.max(0.42, Math.min(1.0, bedRatio));
  const bedH = H * clampedBed;

  // Lower cuticle curve follows natural rounded nail fold (0..26% of bed height from bottom)
  const cuticleCornerY = CUTICLE_Y - Math.min(46, Math.max(24, bedH * 0.28));
  const cuticleCtrlY = cuticleCornerY + (CUTICLE_Y - cuticleCornerY) * 0.72;

  // Keep sidewalls straight & 100% wide over the natural nail bed before sculpting the free edge
  const bedCoverage = shape === 'Almond' || shape === 'Coffin' || shape === 'Stiletto' ? 0.90 : 0.80;
  const taperStartY = Math.max(TIP_Y + 14, CUTICLE_Y - bedH * (clampedBed > 0.78 ? 0.76 : bedCoverage));
  const span = Math.max(12, taperStartY - TIP_Y);

  const cuticleArc = `L 100,${cuticleCornerY.toFixed(1)} C 100,${cuticleCtrlY.toFixed(1)} 82,${CUTICLE_Y} 50,${CUTICLE_Y} C 18,${CUTICLE_Y} 0,${cuticleCtrlY.toFixed(1)} 0,${cuticleCornerY.toFixed(1)} Z`;

  switch (shape) {
    case 'Almond': {
      const cY = (taperStartY - span * 0.44).toFixed(1);
      const tipShoulderX = clampedBed > 0.85 ? 24 : clampedBed > 0.68 ? 20 : 16;
      return `M 0,${cuticleCornerY.toFixed(1)} L 0,${taperStartY.toFixed(1)} C 0,${cY} ${50 - tipShoulderX},${TIP_Y + 2} 50,${TIP_Y} C ${50 + tipShoulderX},${TIP_Y + 2} 100,${cY} 100,${taperStartY.toFixed(1)} ${cuticleArc}`;
    }
    case 'Stiletto': {
      const shoulderY = clampedBed > 0.82 ? Math.max(TIP_Y + 20, taperStartY - span * 0.22) : taperStartY;
      const cY = (shoulderY - (shoulderY - TIP_Y) * 0.40).toFixed(1);
      const topY = clampedBed > 0.82 ? TIP_Y + 2 : 3;
      return `M 0,${cuticleCornerY.toFixed(1)} L 0,${shoulderY.toFixed(1)} C 2,${cY} 36,${(topY + (shoulderY - topY) * 0.28).toFixed(1)} 48,${topY} Q 50,${topY - 1} 52,${topY} C 64,${(topY + (shoulderY - topY) * 0.28).toFixed(1)} 98,${cY} 100,${shoulderY.toFixed(1)} ${cuticleArc}`;
    }
    case 'Coffin': {
      const flatHalf = clampedBed > 0.85 ? 28 : clampedBed > 0.68 ? 23 : 19;
      const cR = 4;
      const leftTop = 50 - flatHalf;
      const rightTop = 50 + flatHalf;
      return `M 0,${cuticleCornerY.toFixed(1)} L 0,${taperStartY.toFixed(1)} L ${leftTop},${TIP_Y + cR} Q ${leftTop + 1},${TIP_Y} ${leftTop + cR},${TIP_Y} L ${rightTop - cR},${TIP_Y} Q ${rightTop - 1},${TIP_Y} ${rightTop},${TIP_Y + cR} L 100,${taperStartY.toFixed(1)} ${cuticleArc}`;
    }
    case 'Square':
      return `M 0,${cuticleCornerY.toFixed(1)} L 0,${TIP_Y + 7} Q 0,${TIP_Y} 10,${TIP_Y} L 90,${TIP_Y} Q 100,${TIP_Y} 100,${TIP_Y + 7} ${cuticleArc}`;
    case 'Squoval':
      return `M 0,${cuticleCornerY.toFixed(1)} L 0,${TIP_Y + 22} Q 2,${TIP_Y} 26,${TIP_Y} L 74,${TIP_Y} Q 98,${TIP_Y} 100,${TIP_Y + 22} ${cuticleArc}`;
    case 'Round': {
      const cY = (taperStartY - span * 0.72).toFixed(1);
      return `M 0,${cuticleCornerY.toFixed(1)} L 0,${taperStartY.toFixed(1)} C 0,${cY} 18,${TIP_Y} 50,${TIP_Y} C 82,${TIP_Y} 100,${cY} 100,${taperStartY.toFixed(1)} ${cuticleArc}`;
    }
    case 'Oval':
    default: {
      const cY = (taperStartY - span * 0.60).toFixed(1);
      return `M 0,${cuticleCornerY.toFixed(1)} L 0,${taperStartY.toFixed(1)} C 0,${cY} 22,${TIP_Y} 50,${TIP_Y} C 78,${TIP_Y} 100,${cY} 100,${taperStartY.toFixed(1)} ${cuticleArc}`;
    }
  }
}

export function getLengthHeightScale(length: NailLength): number {
  switch (length) {
    case 'Extra Short':
      return 0.68;
    case 'Short':
      return 0.82;
    case 'Medium':
      return 0.96;
    case 'Long':
      return 1.12;
    case 'Extra Long':
      return 1.26;
  }
}

function parseHex(hex: string): [number, number, number] {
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

function rgbToHex(r: number, g: number, b: number): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return `#${clamp(r).toString(16).padStart(2, '0')}${clamp(g).toString(16).padStart(2, '0')}${clamp(b).toString(16).padStart(2, '0')}`;
}

function mixHex(hexA: string, hexB: string, t: number): string {
  const [r1, g1, b1] = parseHex(hexA);
  const [r2, g2, b2] = parseHex(hexB);
  const k = Math.max(0, Math.min(1, t));
  return rgbToHex(r1 + (r2 - r1) * k, g1 + (g2 - g1) * k, b1 + (b2 - b1) * k);
}

function getLuminance(hex: string): number {
  const [r, g, b] = parseHex(hex);
  return (0.299 * r + 0.587 * g + 0.114 * b) / 255;
}

function isMetallicLikeColor(hex: string): boolean {
  const [r, g, b] = parseHex(hex);
  const lum = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const sat = Math.max(r, g, b) - Math.min(r, g, b);
  // Warm golds, champagnes, rose golds, bronzes, and crisp silvers
  const warmGold = r >= g && g >= b - 10 && lum > 0.36 && lum < 0.88 && sat > 22;
  const coolSilver = sat < 24 && lum > 0.56 && lum < 0.90;
  return warmGold || coolSilver;
}

interface SingleNailSvgProps {
  config: FingerNailConfig;
  width?: number;
  height?: number;
  fillContainer?: boolean;
  bedRatio?: number;
  className?: string;
}

export const SingleNailSvg: React.FC<SingleNailSvgProps> = ({
  config,
  width = 74,
  height = 132,
  fillContainer = false,
  bedRatio,
  className = '',
}) => {
  const uid = useId().replace(/:/g, '');
  const clipId = `nail-clip-${uid}`;
  const baseBodyId = `nail-body-${uid}`;
  const ombreId = `nail-ombre-${uid}`;
  const auraId = `nail-aura-${uid}`;
  const tipGradId = `nail-tip-${uid}`;
  const cCurveId = `nail-ccurve-${uid}`;
  const apexGlowId = `nail-apex-${uid}`;
  const chromeId = `nail-chrome-${uid}`;
  const catEyeBaseId = `nail-cateye-base-${uid}`;
  const catEyeBeamId = `nail-cateye-beam-${uid}`;
  const catEyeCoreId = `nail-cateye-core-${uid}`;
  const velvetId = `nail-velvet-${uid}`;
  const cuticleShadeId = `nail-cuticle-${uid}`;
  const freeEdgeShadeId = `nail-freeedge-${uid}`;
  const glossBlurId = `nail-gblur-${uid}`;
  const softBlurId = `nail-sblur-${uid}`;
  const pearlId = `nail-pearl-${uid}`;
  const matteDomeId = `nail-matte-${uid}`;

  const effectiveBedRatio = bedRatio ?? (1 / (1 + getLengthExtensionFactor(config.length)));
  const pathD = getNailSvgPath(config.shape, effectiveBedRatio);
  const scaleY = getLengthHeightScale(config.length);
  const scaledHeight = Math.round(height * scaleY);

  // Derived color tones for lifelike 3D gel light response
  const baseLum = getLuminance(config.baseColor);
  const isDarkBase = baseLum < 0.42;
  const baseShadow = mixHex(config.baseColor, '#120A12', isDarkBase ? 0.58 : 0.40);
  const baseDeepEdge = mixHex(config.baseColor, '#0D070E', isDarkBase ? 0.72 : 0.50);
  const baseCrown = mixHex(config.baseColor, '#FFF8F4', isDarkBase ? 0.24 : 0.34);
  const baseWarmBounce = mixHex(config.baseColor, '#F4DFD4', isDarkBase ? 0.14 : 0.18);

  const tipIsMetallic = isMetallicLikeColor(config.tipColor);
  const tipDark = mixHex(config.tipColor, '#261812', 0.42);
  const tipLight = mixHex(config.tipColor, '#FFFDF7', tipIsMetallic ? 0.62 : 0.30);
  const tipMid = mixHex(config.tipColor, '#FFF7EA', tipIsMetallic ? 0.22 : 0.10);

  // Cat-eye pigment tint shifts richly from deep espresso/burgundy to warm rose-silver sheen
  const catShimmer = isDarkBase
    ? mixHex(config.baseColor, '#F8DCE6', 0.66)
    : mixHex(config.baseColor, '#FFFFFF', 0.78);
  const catCore = isDarkBase
    ? mixHex(config.baseColor, '#FFF7FA', 0.88)
    : '#FFFFFF';

  // Classic salon smile-line French tip: center sits higher (smaller y), sides sweep down (larger y)
  const frenchCenterY = Math.round(Math.max(22, Math.min(48, 22 + (1 - effectiveBedRatio) * 44)));
  const smileDepth =
    config.shape === 'Square' || config.shape === 'Squoval'
      ? 14
      : config.shape === 'Coffin'
      ? 18
      : Math.round(24 + (1 - effectiveBedRatio) * 16);
  const frenchSideY = frenchCenterY + smileDepth;
  const frenchCtrlY = Math.max(4, frenchCenterY - Math.round(smileDepth * 0.45));
  const frenchPathD = `M -6,-2 L 106,-2 L 106,${frenchSideY} Q 50,${frenchCtrlY} -6,${frenchSideY} Z`;
  const frenchLineD = `M -4,${frenchSideY} Q 50,${frenchCtrlY} 104,${frenchSideY}`;

  const isGlossySurface =
    config.finish === 'Glossy' ||
    config.finish === 'Cat Eye' ||
    config.finish === 'Glitter' ||
    config.finish === 'Chrome' ||
    config.finish === 'Metallic';

  const hasWetCatEyeGlow = config.finish === 'Cat Eye';

  return (
    <svg
      width={fillContainer ? '100%' : width}
      height={fillContainer ? '100%' : scaledHeight}
      viewBox="0 0 100 180"
      preserveAspectRatio={fillContainer ? 'none' : 'xMidYMid meet'}
      className={`overflow-visible drop-shadow-[0_3px_5px_rgba(0,0,0,0.48)] transition-transform duration-200 ${
        fillContainer ? 'block w-full h-full' : ''
      } ${className}`}
      role="img"
      aria-label={`${config.label} nail in ${config.shape} shape, ${config.finish} finish`}
    >
      <defs>
        <clipPath id={clipId}>
          <path d={pathD} />
        </clipPath>

        {/* Soft Gaussian blurs for wet studio reflections and airbrushed pigments */}
        <filter id={glossBlurId} x="-35%" y="-20%" width="170%" height="140%">
          <feGaussianBlur stdDeviation="2.1" />
        </filter>
        <filter id={softBlurId} x="-40%" y="-30%" width="180%" height="160%">
          <feGaussianBlur stdDeviation="6.2" />
        </filter>

        {/* Sculpted cylindrical 3D gel base body */}
        <linearGradient id={baseBodyId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor={baseDeepEdge} />
          <stop offset="11%" stopColor={baseShadow} />
          <stop offset="28%" stopColor={config.baseColor} />
          <stop offset="44%" stopColor={baseCrown} />
          <stop offset="62%" stopColor={config.baseColor} />
          <stop offset="86%" stopColor={baseWarmBounce} />
          <stop offset="96%" stopColor={baseShadow} />
          <stop offset="100%" stopColor={baseDeepEdge} />
        </linearGradient>

        {/* Airbrushed Ombré vertical melt */}
        <linearGradient id={ombreId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={config.tipColor} />
          <stop offset="30%" stopColor={mixHex(config.tipColor, config.baseColor, 0.36)} />
          <stop offset="62%" stopColor={mixHex(config.tipColor, config.baseColor, 0.84)} />
          <stop offset="100%" stopColor={config.baseColor} />
        </linearGradient>

        {/* Airbrushed blush aura center glow */}
        <radialGradient id={auraId} cx="50%" cy="48%" r="44%">
          <stop offset="0%" stopColor={config.tipColor} stopOpacity="0.92" />
          <stop offset="48%" stopColor={config.tipColor} stopOpacity="0.46" />
          <stop offset="100%" stopColor={config.tipColor} stopOpacity="0" />
        </radialGradient>

        {/* Metallic / sculpted French tip gradient */}
        <linearGradient id={tipGradId} x1="0" y1="0" x2="1" y2="0.2">
          <stop offset="0%" stopColor={tipDark} />
          <stop offset="22%" stopColor={config.tipColor} />
          <stop offset="42%" stopColor={tipLight} />
          <stop offset="58%" stopColor={tipMid} />
          <stop offset="78%" stopColor={config.tipColor} />
          <stop offset="100%" stopColor={tipDark} />
        </linearGradient>

        {/* Lateral C-curve shading overlay */}
        <linearGradient id={cCurveId} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="rgba(12,7,14,0.48)" />
          <stop offset="13%" stopColor="rgba(12,7,14,0.18)" />
          <stop offset="32%" stopColor="rgba(255,250,246,0.10)" />
          <stop offset="52%" stopColor="rgba(255,255,255,0.02)" />
          <stop offset="78%" stopColor="rgba(255,236,226,0.10)" />
          <stop offset="92%" stopColor="rgba(12,7,14,0.22)" />
          <stop offset="100%" stopColor="rgba(12,7,14,0.48)" />
        </linearGradient>

        {/* Raised gel apex luminous crown */}
        <radialGradient id={apexGlowId} cx="42%" cy="38%" r="58%">
          <stop offset="0%" stopColor="rgba(255,255,255,0.24)" />
          <stop offset="55%" stopColor="rgba(255,255,255,0.04)" />
          <stop offset="100%" stopColor="rgba(12,7,14,0.12)" />
        </radialGradient>

        {/* Liquid mirror chrome horizon */}
        <linearGradient id={chromeId} x1="0" y1="0.06" x2="1" y2="0.18">
          <stop offset="0%" stopColor="rgba(16,10,18,0.52)" />
          <stop offset="18%" stopColor="rgba(255,250,246,0.28)" />
          <stop offset="34%" stopColor="rgba(255,255,255,0.88)" />
          <stop offset="48%" stopColor="rgba(40,26,38,0.34)" />
          <stop offset="68%" stopColor="rgba(255,244,238,0.62)" />
          <stop offset="86%" stopColor="rgba(255,255,255,0.22)" />
          <stop offset="100%" stopColor="rgba(16,10,18,0.52)" />
        </linearGradient>

        {/* Deep velvety perimeter for magnetic cat-eye */}
        <radialGradient id={catEyeBaseId} cx="48%" cy="48%" r="64%">
          <stop offset="0%" stopColor="rgba(255,235,244,0.16)" />
          <stop offset="60%" stopColor="rgba(12,7,14,0.14)" />
          <stop offset="100%" stopColor="rgba(8,4,10,0.54)" />
        </radialGradient>

        {/* Wide feathered magnetic cat-eye silk halo */}
        <linearGradient id={catEyeBeamId} x1="0.06" y1="0.06" x2="0.94" y2="0.90">
          <stop offset="12%" stopColor={catShimmer} stopOpacity="0" />
          <stop offset="36%" stopColor={catShimmer} stopOpacity="0.28" />
          <stop offset="50%" stopColor={catShimmer} stopOpacity="0.86" />
          <stop offset="64%" stopColor={catShimmer} stopOpacity="0.24" />
          <stop offset="88%" stopColor={catShimmer} stopOpacity="0" />
        </linearGradient>

        {/* Razor-sharp silky inner cat-eye core */}
        <linearGradient id={catEyeCoreId} x1="0.10" y1="0.08" x2="0.90" y2="0.88">
          <stop offset="40%" stopColor={catCore} stopOpacity="0" />
          <stop offset="50%" stopColor={catCore} stopOpacity="0.92" />
          <stop offset="60%" stopColor={catCore} stopOpacity="0" />
        </linearGradient>

        {/* Velvet magnetic silk aura */}
        <radialGradient id={velvetId} cx="46%" cy="40%" r="58%">
          <stop offset="0%" stopColor={mixHex(config.baseColor, '#FFF4F8', 0.62)} stopOpacity="0.62" />
          <stop offset="42%" stopColor={mixHex(config.baseColor, '#FFE8EE', 0.28)} stopOpacity="0.22" />
          <stop offset="78%" stopColor="rgba(14,8,16,0.14)" />
          <stop offset="100%" stopColor="rgba(10,6,12,0.44)" />
        </radialGradient>

        {/* Matte satin powder diffused dome */}
        <radialGradient id={matteDomeId} cx="46%" cy="36%" r="64%">
          <stop offset="0%" stopColor="rgba(255,250,246,0.22)" />
          <stop offset="52%" stopColor="rgba(255,248,244,0.06)" />
          <stop offset="100%" stopColor="rgba(14,10,16,0.26)" />
        </radialGradient>

        {/* Grounding cuticle fold contact shadow */}
        <linearGradient id={cuticleShadeId} x1="0" y1="1" x2="0" y2="0.72">
          <stop offset="0%" stopColor="rgba(10,5,10,0.52)" />
          <stop offset="38%" stopColor="rgba(18,10,16,0.24)" />
          <stop offset="100%" stopColor="rgba(18,10,16,0)" />
        </linearGradient>

        {/* Subtle tip translucency / thickness bevel */}
        <linearGradient id={freeEdgeShadeId} x1="0" y1="0" x2="0" y2="0.18">
          <stop offset="0%" stopColor="rgba(255,255,255,0.26)" />
          <stop offset="28%" stopColor="rgba(255,255,255,0.04)" />
          <stop offset="100%" stopColor="rgba(255,255,255,0)" />
        </linearGradient>

        {/* 3D pearl radial lighting */}
        <radialGradient id={pearlId} cx="35%" cy="32%" r="68%">
          <stop offset="0%" stopColor="#FFFFFF" />
          <stop offset="34%" stopColor="#FAF3EB" />
          <stop offset="72%" stopColor="#DFCFC2" />
          <stop offset="100%" stopColor="#A99282" />
        </radialGradient>
      </defs>

      <g clipPath={`url(#${clipId})`}>
        {/* 1. Opaque sculpted base gel coat with authentic C-curve value shift */}
        <rect
          x="0"
          y="0"
          width="100"
          height="180"
          fill={config.artStyle === 'Ombré' ? `url(#${ombreId})` : `url(#${baseBodyId})`}
        />

        {/* Soft airbrushed aura bloom for Ombré */}
        {config.artStyle === 'Ombré' && (
          <ellipse cx="50" cy="84" rx="44" ry="62" fill={`url(#${auraId})`} />
        )}

        {/* 2. Raised gel apex and cylindrical curvature shading */}
        <rect x="0" y="0" width="100" height="180" fill={`url(#${apexGlowId})`} />
        <rect x="0" y="0" width="100" height="180" fill={`url(#${cCurveId})`} />

        {/* 3. Classic sculpted French tip with metallic/salon shimmer & crisp smile line */}
        {(config.hasFrenchTip || config.artStyle === 'French Tips') && (
          <g>
            <path d={frenchPathD} fill={`url(#${tipGradId})`} />
            <path
              d={frenchLineD}
              fill="none"
              stroke="rgba(255,252,245,0.42)"
              strokeWidth="1.2"
            />
          </g>
        )}

        {/* 4. Realistic hand-painted & sculpted nail art layers */}
        {config.artStyle === 'Marble' && (
          <g fill="none" strokeLinecap="round">
            <path
              d="M -2,148 C 28,108 66,126 98,54"
              stroke={mixHex(config.tipColor, config.baseColor, 0.45)}
              strokeWidth="11"
              opacity="0.34"
              filter={`url(#${softBlurId})`}
            />
            <path
              d="M 8,92 C 36,68 58,92 96,24"
              stroke={mixHex(config.tipColor, '#FFFFFF', 0.48)}
              strokeWidth="7"
              opacity="0.32"
              filter={`url(#${softBlurId})`}
            />
            <path
              d="M 2,152 C 30,112 68,128 94,54"
              stroke={`url(#${tipGradId})`}
              strokeWidth="2.1"
              opacity="0.90"
            />
            <path
              d="M 18,96 C 42,74 52,92 90,30"
              stroke={`url(#${tipGradId})`}
              strokeWidth="1.2"
              opacity="0.82"
            />
            <path
              d="M 38,166 C 56,132 72,136 96,94"
              stroke={tipLight}
              strokeWidth="1.0"
              opacity="0.72"
            />
          </g>
        )}

        {config.artStyle === 'Abstract' && (
          <g fill="none" strokeLinecap="round">
            <path
              d="M 10,140 C 36,92 66,118 90,46"
              stroke="rgba(14,8,14,0.22)"
              strokeWidth="5.4"
              transform="translate(1 2)"
              filter={`url(#${glossBlurId})`}
            />
            <path
              d="M 10,138 C 36,92 66,118 90,46"
              stroke={`url(#${tipGradId})`}
              strokeWidth="4.2"
              opacity="0.95"
            />
            <ellipse
              cx="32"
              cy="76"
              rx="14"
              ry="16"
              fill={config.tipColor}
              opacity="0.28"
              filter={`url(#${softBlurId})`}
            />
            <ellipse cx="66" cy="120" rx="8" ry="10" fill="#FFFFFF" opacity="0.22" filter={`url(#${softBlurId})`} />
          </g>
        )}

        {config.artStyle === 'Geometric' && (
          <g fill="none">
            <line
              x1="0"
              y1="90"
              x2="100"
              y2="52"
              stroke="rgba(16,10,14,0.26)"
              strokeWidth="3.2"
              transform="translate(0 1.4)"
            />
            <line x1="0" y1="89" x2="100" y2="51" stroke={`url(#${tipGradId})`} strokeWidth="2.5" />
            <line x1="4" y1="112" x2="96" y2="112" stroke={`url(#${tipGradId})`} strokeWidth="1.4" opacity="0.92" />
            <polygon
              points="50,64 60,81 50,98 40,81"
              fill={`url(#${tipGradId})`}
              fillOpacity="0.34"
              stroke={`url(#${tipGradId})`}
              strokeWidth="1.3"
            />
          </g>
        )}

        {config.artStyle === 'Floral' && (
          <g>
            {[
              { cx: 48, cy: 96, s: 1 },
              { cx: 26, cy: 136, s: 0.72 },
              { cx: 72, cy: 62, s: 0.62 },
            ].map((flower, idx) => (
              <g
                key={idx}
                transform={`translate(${flower.cx}, ${flower.cy}) scale(${flower.s})`}
              >
                {[0, 72, 144, 216, 288].map((deg) => (
                  <ellipse
                    key={deg}
                    cx="0"
                    cy="-9"
                    rx="4.6"
                    ry="6.6"
                    fill="#FFFBF7"
                    opacity="0.92"
                    transform={`rotate(${deg})`}
                  />
                ))}
                <circle cx="0" cy="0" r="3.6" fill={`url(#${tipGradId})`} />
              </g>
            ))}
          </g>
        )}

        {config.artStyle === 'Animal Print' && (
          <g>
            {/* Layered translucent tortoiseshell amber + espresso organic blotches */}
            <ellipse cx="32" cy="64" rx="22" ry="18" fill="#5A2810" opacity="0.36" filter={`url(#${softBlurId})`} />
            <ellipse cx="64" cy="112" rx="24" ry="20" fill="#4E220D" opacity="0.34" filter={`url(#${softBlurId})`} />
            {[
              [28, 58, 10.5, 6.8, 22, '#2B150B'],
              [66, 78, 11.2, 7.2, -16, '#3B1E10'],
              [38, 114, 12.2, 7.6, -12, '#241108'],
              [68, 138, 9.5, 6.4, 24, '#361B0D'],
              [52, 34, 7.8, 5.4, 12, '#2E170B'],
              [24, 146, 7.2, 5.0, -28, '#4A2410'],
            ].map(([sx, sy, rx, ry, rot, fill], idx) => (
              <g key={idx}>
                <ellipse
                  cx={sx as number}
                  cy={sy as number}
                  rx={(rx as number) + 2.2}
                  ry={(ry as number) + 1.8}
                  fill="#B86B2F"
                  opacity="0.46"
                  transform={`rotate(${rot} ${sx} ${sy})`}
                />
                <ellipse
                  cx={sx as number}
                  cy={sy as number}
                  rx={rx as number}
                  ry={ry as number}
                  fill={fill as string}
                  opacity="0.86"
                  transform={`rotate(${rot} ${sx} ${sy})`}
                />
              </g>
            ))}
          </g>
        )}

        {config.artStyle === '3D Art' && (
          <g fill="none" strokeLinecap="round">
            <path
              d="M 18,132 C 36,92 66,96 84,42"
              stroke="rgba(14,8,14,0.28)"
              strokeWidth="8.5"
              transform="translate(1.5 2.5)"
              filter={`url(#${glossBlurId})`}
            />
            <path
              d="M 18,130 C 36,90 66,94 84,40"
              stroke="rgba(255,255,255,0.44)"
              strokeWidth="6.8"
            />
            <path
              d="M 16,127 C 34,88 64,92 82,38"
              stroke="rgba(255,255,255,0.92)"
              strokeWidth="2.0"
            />
            <ellipse
              cx="30"
              cy="68"
              rx="6.8"
              ry="12"
              fill="rgba(255,255,255,0.18)"
              stroke="rgba(255,255,255,0.82)"
              strokeWidth="1.2"
            />
            <ellipse cx="28" cy="64" rx="2" ry="5" fill="#FFFFFF" opacity="0.85" />
          </g>
        )}

        {config.artStyle === 'Minimalist' && (
          <g>
            <circle cx="50" cy="146" r="3.4" fill={`url(#${tipGradId})`} />
            <line
              x1="18"
              y1="68"
              x2="82"
              y2="68"
              stroke={`url(#${tipGradId})`}
              strokeWidth="1.5"
              opacity="0.85"
            />
          </g>
        )}

        {/* 5. Multi-depth micro glitter flecks */}
        {(config.hasGlitter || config.finish === 'Glitter') && (
          <g>
            {[
              [26, 36, 1.9], [44, 24, 1.2], [68, 42, 2.0], [35, 68, 1.6],
              [58, 62, 1.1], [74, 88, 1.8], [24, 98, 1.5], [52, 104, 2.1],
              [42, 128, 1.2], [66, 122, 1.6], [30, 146, 1.4], [58, 148, 1.8],
              [70, 26, 1.0], [22, 54, 1.2], [48, 84, 1.0], [62, 98, 1.3],
              [38, 44, 1.4], [56, 126, 1.1], [76, 62, 1.3], [18, 118, 1.0],
            ].map(([gx, gy, gr], idx) => (
              <g key={idx}>
                <circle
                  cx={gx}
                  cy={gy}
                  r={gr}
                  fill={idx % 3 === 0 ? '#FFFFFF' : idx % 3 === 1 ? '#F6DFA8' : '#F8DCE6'}
                  opacity={idx % 2 === 0 ? 0.92 : 0.68}
                />
                {idx % 5 === 0 && (
                  <path
                    d={`M ${gx - gr * 2.1},${gy} L ${gx + gr * 2.1},${gy} M ${gx},${gy - gr * 2.1} L ${gx},${gy + gr * 2.1}`}
                    stroke="#FFFFFF"
                    strokeWidth="0.7"
                    opacity="0.78"
                  />
                )}
              </g>
            ))}
          </g>
        )}

        {/* 6. Finish optical layer — matches macro salon photography (e.g. Image A cat-eye) */}
        {(config.finish === 'Chrome' || config.finish === 'Metallic') && (
          <g>
            <rect x="0" y="0" width="100" height="180" fill={`url(#${chromeId})`} />
            <path
              d="M 22,150 Q 17,84 26,22 L 32,22 Q 24,84 29,150 Z"
              fill="rgba(255,255,255,0.62)"
              filter={`url(#${glossBlurId})`}
            />
          </g>
        )}

        {hasWetCatEyeGlow && (
          <g>
            {/* Deep velvety outer edge halo makes the magnetic strip glow off the screen */}
            <rect x="0" y="0" width="100" height="180" fill={`url(#${catEyeBaseId})`} />
            {/* Wide soft feathered magnetic pigment beam */}
            <rect x="0" y="0" width="100" height="180" fill={`url(#${catEyeBeamId})`} />
            {/* Razor crisp silky core shimmer */}
            <rect x="0" y="0" width="100" height="180" fill={`url(#${catEyeCoreId})`} />
            {/* Fine sparkling magnetic micro dust along the diagonal shimmer */}
            {[
              [22, 118, 0.9], [34, 106, 0.7], [46, 94, 1.0], [56, 82, 0.8],
              [66, 70, 0.9], [74, 58, 0.7], [38, 92, 0.6], [58, 74, 0.7],
              [48, 86, 0.8], [62, 66, 0.6], [28, 112, 0.6], [70, 52, 0.8],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#FFF8FA" opacity="0.72" />
            ))}
          </g>
        )}

        {config.finish === 'Velvet' && (
          <g>
            <rect x="0" y="0" width="100" height="180" fill={`url(#${velvetId})`} />
            <path
              d="M 18,144 C 34,98 62,74 84,30"
              stroke={catShimmer}
              strokeWidth="12"
              strokeLinecap="round"
              opacity="0.22"
              filter={`url(#${softBlurId})`}
            />
            {[
              [28, 62, 0.7], [52, 74, 0.8], [68, 52, 0.6], [42, 106, 0.7],
              [60, 118, 0.6], [34, 134, 0.7], [70, 88, 0.6], [46, 46, 0.7],
            ].map(([cx, cy, r], i) => (
              <circle key={i} cx={cx} cy={cy} r={r} fill="#FFFFFF" opacity="0.58" />
            ))}
          </g>
        )}

        {config.finish === 'Matte' && (
          <rect x="0" y="0" width="100" height="180" fill={`url(#${matteDomeId})`} />
        )}

        {/* 7. Wet glass studio softbox reflection ribbons (for Glossy, Cat Eye, Chrome, Glitter) */}
        {isGlossySurface && (
          <g>
            {/* Primary long curved window softbox reflection following C-curve apex */}
            <path
              d="M 22,138 C 17,98 18,52 28,22 C 31,19 36,20 35,25 C 27,54 26,96 29,136 C 29,141 23,142 22,138 Z"
              fill="rgba(255,255,255,0.68)"
              filter={`url(#${glossBlurId})`}
            />
            {/* Crisp sharp specular core inside wet softbox ribbon */}
            <path
              d="M 24.5,126 C 21,94 22,56 29.5,28 C 30.8,26 32.8,27 32,30 C 26,56 25,92 27.5,125 C 27.8,128 24.8,128.5 24.5,126 Z"
              fill="rgba(255,255,255,0.88)"
            />
            {/* Secondary delicate right-side ambient bounce sliver */}
            <path
              d="M 79,118 C 82,92 81,58 76,34 C 75,31 78.5,31 79.5,34 C 84.5,58 85,92 82,118 C 81.5,121 78.5,120.5 79,118 Z"
              fill="rgba(255,252,250,0.28)"
              filter={`url(#${glossBlurId})`}
            />
            {/* Micro cuticle wet pinpoint dot */}
            <ellipse
              cx="27"
              cy="149"
              rx="3.4"
              ry="5.2"
              fill="rgba(255,255,255,0.52)"
              filter={`url(#${glossBlurId})`}
            />
          </g>
        )}

        {/* Free-edge glass top-coat highlight & cuticle grounding shadow */}
        <rect x="0" y="0" width="100" height="36" fill={`url(#${freeEdgeShadeId})`} />
        <rect x="0" y="130" width="100" height="50" fill={`url(#${cuticleShadeId})`} />

        {/* 8. Shaded 3D pearls / rhinestones with contact drop shadows & catchlights */}
        {(config.hasRhinestones || config.artStyle === 'Rhinestones') && (
          <g>
            {[
              { cx: 50, cy: 146, r: 5.8 },
              { cx: 37.5, cy: 138.5, r: 3.6 },
              { cx: 62.5, cy: 138.5, r: 3.6 },
            ].map((stone, i) => (
              <g key={i}>
                {/* Dark contact shadow underneath stone */}
                <ellipse
                  cx={stone.cx + 0.6}
                  cy={stone.cy + stone.r * 0.45}
                  rx={stone.r * 0.98}
                  ry={stone.r * 0.72}
                  fill="rgba(8,4,10,0.52)"
                />
                {/* Metallic bezel collar */}
                <circle
                  cx={stone.cx}
                  cy={stone.cy}
                  r={stone.r + 0.6}
                  fill={`url(#${tipGradId})`}
                />
                {/* 3D pearl dome */}
                <circle cx={stone.cx} cy={stone.cy} r={stone.r - 0.15} fill={`url(#${pearlId})`} />
                {/* Studio pinpoint catchlight */}
                <circle
                  cx={stone.cx - stone.r * 0.30}
                  cy={stone.cy - stone.r * 0.30}
                  r={stone.r * 0.28}
                  fill="#FFFFFF"
                />
              </g>
            ))}
          </g>
        )}
      </g>

      {/* Delicate translucent top-coat inner bevel + subtle outer contact rim */}
      <path d={pathD} fill="none" stroke="rgba(255,255,255,0.20)" strokeWidth="0.9" />
      <path d={pathD} fill="none" stroke="rgba(12,7,14,0.34)" strokeWidth="1.2" />
    </svg>
  );
};

interface HandSetPreviewProps {
  fingers: Record<FingerKey, FingerNailConfig>;
  selectedFinger?: FingerKey | null;
  onSelectFinger?: (finger: FingerKey) => void;
  compact?: boolean;
  className?: string;
}

export const HandSetPreview: React.FC<HandSetPreviewProps> = ({
  fingers,
  selectedFinger = null,
  onSelectFinger,
  compact = false,
  className = '',
}) => {
  const layout: Array<{ key: FingerKey; w: number; h: number; offset: string }> = compact
    ? [
        { key: 'thumb', w: 34, h: 58, offset: 'translate-y-4 -rotate-6' },
        { key: 'index', w: 32, h: 66, offset: 'translate-y-1' },
        { key: 'middle', w: 34, h: 72, offset: 'translate-y-0' },
        { key: 'ring', w: 32, h: 65, offset: 'translate-y-1' },
        { key: 'pinky', w: 26, h: 54, offset: 'translate-y-5 rotate-6' },
      ]
    : [
        { key: 'thumb', w: 66, h: 112, offset: 'translate-y-8 -rotate-6' },
        { key: 'index', w: 62, h: 128, offset: 'translate-y-2' },
        { key: 'middle', w: 68, h: 138, offset: 'translate-y-0' },
        { key: 'ring', w: 62, h: 126, offset: 'translate-y-2' },
        { key: 'pinky', w: 50, h: 102, offset: 'translate-y-9 rotate-6' },
      ];

  return (
    <div
      className={`flex items-end justify-center ${
        compact ? 'gap-2.5 pt-4 pb-6' : 'gap-3 sm:gap-5 pt-6 pb-8'
      } ${className}`}
    >
      {layout.map(({ key, w, h, offset }) => {
        const cfg = fingers[key];
        const meta = FINGERS.find((f) => f.key === key);
        const isSelected = selectedFinger === key;

        if (onSelectFinger) {
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectFinger(key)}
              className={`group flex flex-col items-center gap-2 focus:outline-none focus-visible:ring-2 focus-visible:ring-[#D6B472] rounded-2xl p-1.5 transition-all cursor-pointer ${
                isSelected ? 'scale-[1.06]' : 'hover:scale-[1.03]'
              }`}
            >
              <div
                className={`relative flex items-end justify-center transition-transform duration-200 ${offset}`}
              >
                <SingleNailSvg config={cfg} width={w} height={h} />
                {isSelected && (
                  <span
                    className="absolute -inset-2 rounded-[2rem] border-2 border-[#D6B472] pointer-events-none"
                    aria-hidden="true"
                  />
                )}
              </div>
              <span
                className={`text-xs font-medium mt-6 whitespace-nowrap transition-colors ${
                  isSelected ? 'text-[#FAF5F0] font-semibold' : 'text-[#C4B9C7] group-hover:text-[#FAF5F0]'
                }`}
              >
                {meta?.label ?? key}
              </span>
            </button>
          );
        }

        return (
          <div key={key} className={`flex flex-col items-center ${offset}`}>
            <SingleNailSvg config={cfg} width={w} height={h} />
          </div>
        );
      })}
    </div>
  );
};
