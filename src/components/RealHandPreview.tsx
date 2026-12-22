import React from 'react';
import type { FingerAnchor, FingerKey, FingerNailConfig, HandToneId } from '../types/nail.ts';
import { FINGERS, HAND_TONE_OPTIONS } from '../data/catalog.ts';
import { getLengthExtensionFactor, SingleNailSvg } from './NailSvgPreview.tsx';

interface HandToneSelectorProps {
  selectedTone: HandToneId;
  onSelectTone: (tone: HandToneId) => void;
  compact?: boolean;
}

export const HandToneSelector: React.FC<HandToneSelectorProps> = ({
  selectedTone,
  onSelectTone,
  compact = false,
}) => {
  return (
    <div className={`flex flex-wrap items-center ${compact ? 'gap-2' : 'gap-2.5'}`}>
      {!compact && (
        <span className="text-xs font-medium text-[#C4B9C7] mr-1 whitespace-nowrap">
          Hand tone
        </span>
      )}
      {HAND_TONE_OPTIONS.map((tone) => {
        const active = selectedTone === tone.id;
        return (
          <button
            key={tone.id}
            type="button"
            onClick={() => onSelectTone(tone.id)}
            title={`${tone.label} skin tone`}
            aria-label={`Select ${tone.label} skin tone hand`}
            className={`inline-flex items-center gap-1.5 rounded-full transition-all cursor-pointer whitespace-nowrap shrink-0 ${
              compact ? 'min-h-[32px] px-2.5 py-1 text-[11px]' : 'min-h-[38px] px-3 py-1.5 text-xs'
            } ${
              active
                ? 'bg-[#2B2028] text-[#FAF5F0] border border-[#D6B472] shadow-[0_0_0_1px_rgba(214,180,114,0.3)]'
                : 'bg-[#1C171E] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50 hover:text-[#FAF5F0]'
            }`}
          >
            <span
              className="w-4 h-4 rounded-full border border-white/25 shrink-0"
              style={{ backgroundColor: tone.swatch }}
              aria-hidden="true"
            />
            <span>{tone.label}</span>
          </button>
        );
      })}
    </div>
  );
};

interface RealHandPreviewProps {
  fingers: Record<FingerKey, FingerNailConfig>;
  handTone: HandToneId;
  selectedFinger?: FingerKey | null;
  onSelectFinger?: (finger: FingerKey) => void;
  compact?: boolean;
  className?: string;
  customImageUrl?: string | null;
  customAlt?: string;
  customAnchors?: Record<FingerKey, FingerAnchor> | null;
}

export const RealHandPreview: React.FC<RealHandPreviewProps> = ({
  fingers,
  handTone,
  selectedFinger = null,
  onSelectFinger,
  compact = false,
  className = '',
  customImageUrl = null,
  customAlt,
  customAnchors = null,
}) => {
  const hand = HAND_TONE_OPTIONS.find((t) => t.id === handTone) ?? HAND_TONE_OPTIONS[0];
  const activeImageUrl = customImageUrl ?? hand.imageUrl;
  const activeAnchors = customAnchors ?? hand.anchors;

  return (
    <div
      className={`relative w-full aspect-[1200/896] overflow-hidden bg-[#151117] select-none ${
        compact ? '' : 'rounded-2xl border border-white/10'
      } ${className}`}
    >
      <img
        src={activeImageUrl}
        alt={customAlt ?? `${hand.label} skin tone hand preview`}
        className="w-full h-full object-cover block pointer-events-none"
        draggable={false}
      />

      {/* Five nails anchored precisely to each real cuticle and full natural nail bed */}
      {FINGERS.map(({ key, label }) => {
        const cfg = fingers[key];
        const anchor = activeAnchors[key];
        const ext = getLengthExtensionFactor(cfg.length);
        // Multiply slightly beyond measured bedLen (+4%) and width (+5%) to eliminate bare-nail peeking on all styles
        const heightPct = anchor.bedLen * (1.04 + ext);
        const bedRatio = Math.min(1, anchor.bedLen / heightPct);
        const widthPct = anchor.width * 1.05;
        const isSelected = selectedFinger === key;

        const baseStyle: React.CSSProperties = {
          left: `${anchor.cx}%`,
          top: `${anchor.cuticleY}%`,
          width: `${widthPct}%`,
          height: `${heightPct}%`,
          transform: `translate(-50%, -97.8%) rotate(${anchor.rot}deg)`,
          transformOrigin: '50% 97.8%',
        };

        if (onSelectFinger) {
          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectFinger(key)}
              aria-label={`Select ${label} finger`}
              style={baseStyle}
              className={`absolute p-0 m-0 border-0 bg-transparent cursor-pointer focus:outline-none transition-transform duration-150 ${
                isSelected ? 'z-20 drop-shadow-[0_0_8px_rgba(214,180,114,0.85)]' : 'z-10 hover:brightness-110'
              }`}
            >
              <SingleNailSvg config={cfg} fillContainer bedRatio={bedRatio} />
              {isSelected && (
                <span
                  aria-hidden="true"
                  className="absolute -inset-1 rounded-full border-2 border-[#D6B472] pointer-events-none"
                />
              )}
            </button>
          );
        }

        return (
          <div key={key} style={baseStyle} className="absolute pointer-events-none z-10">
            <SingleNailSvg config={cfg} fillContainer bedRatio={bedRatio} />
          </div>
        );
      })}

      {/* Subtle studio vignette */}
      <div
        className="absolute inset-0 pointer-events-none bg-gradient-to-t from-[#120F14]/50 via-transparent to-transparent"
        aria-hidden="true"
      />
    </div>
  );
};
