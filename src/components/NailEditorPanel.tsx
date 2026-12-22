import React, { useState } from 'react';
import {
  Camera,
  CopyCheck,
  Download,
  Redo2,
  RotateCcw,
  Save,
  Sparkles,
  Undo2,
} from 'lucide-react';
import type {
  FingerKey,
  FingerNailConfig,
  HandToneId,
  NailArtStyle,
  NailFinish,
  NailLength,
  NailShape,
} from '../types/nail.ts';
import {
  createUniformFingers,
  CURATED_SWATCHES,
  FINGERS,
  HAND_TONE_OPTIONS,
  NAIL_ART_STYLES,
  NAIL_FINISHES,
  NAIL_LENGTHS,
  NAIL_SHAPES,
} from '../data/catalog.ts';
import { SingleNailSvg } from './NailSvgPreview.tsx';
import { HeroHandCustomiser } from './HeroHandCustomiser.tsx';
import { HandToneSelector, RealHandPreview } from './RealHandPreview.tsx';
import { downloadDataUrl, renderRealHandNailSetToPngDataUrl } from '../utils/imageTools.ts';
import { renderHeroHandToPngDataUrl } from '../data/heroHand.ts';

interface NailEditorPanelProps {
  fingers: Record<FingerKey, FingerNailConfig>;
  handTone: HandToneId;
  onChangeHandTone: (tone: HandToneId) => void;
  onChangeFingers: (next: Record<FingerKey, FingerNailConfig>) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onReset: () => void;
  onRegenerateWithAI: (promptSummary: string) => void;
  onSaveDesign: (title: string, previewImageUrl?: string) => void;
  onTryOn: () => void;
  useHeroHand?: boolean;
  onToggleHeroHand?: (useHero: boolean) => void;
}

export const NailEditorPanel: React.FC<NailEditorPanelProps> = ({
  fingers,
  handTone,
  onChangeHandTone,
  onChangeFingers,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onReset,
  onRegenerateWithAI,
  onSaveDesign,
  onTryOn,
  useHeroHand = false,
  onToggleHeroHand,
}) => {
  const [selectedFinger, setSelectedFinger] = useState<FingerKey>('ring');
  const [designTitle, setDesignTitle] = useState(
    useHeroHand ? 'Velvet Rose Custom Look' : 'Custom Atelier Set'
  );
  const [notice, setNotice] = useState<string | null>(null);

  const active = fingers[selectedFinger];
  const activeHand = HAND_TONE_OPTIONS.find((t) => t.id === handTone) ?? HAND_TONE_OPTIONS[0];

  const updateActive = (patch: Partial<FingerNailConfig>) => {
    onChangeFingers({
      ...fingers,
      [selectedFinger]: {
        ...active,
        ...patch,
      },
    });
  };

  const applyToAll = () => {
    onChangeFingers(
      createUniformFingers({
        baseColor: active.baseColor,
        tipColor: active.tipColor,
        shape: active.shape,
        length: active.length,
        finish: active.finish,
        hasFrenchTip: active.hasFrenchTip,
        hasGlitter: active.hasGlitter,
        hasRhinestones: active.hasRhinestones,
        artStyle: active.artStyle,
      })
    );
    setNotice(`Applied ${active.label} nail style to all five fingers.`);
    setTimeout(() => setNotice(null), 2400);
  };

  const handleDownloadPng = async () => {
    const url = useHeroHand
      ? await renderHeroHandToPngDataUrl(fingers, handTone)
      : await renderRealHandNailSetToPngDataUrl(activeHand, fingers);
    if (url) {
      const slug = designTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'nailboss-set';
      downloadDataUrl(url, `${slug}.png`);
      setNotice('High-resolution hand preview downloaded.');
      setTimeout(() => setNotice(null), 2400);
    }
  };

  const buildEditorSummary = () => {
    const parts = FINGERS.map(({ key, label }) => {
      const f = fingers[key];
      const extras = [
        f.hasFrenchTip ? `French tip in ${f.tipColor}` : '',
        f.hasGlitter ? 'subtle glitter' : '',
        f.hasRhinestones ? 'rhinestone pearls' : '',
        f.artStyle !== 'None' ? `${f.artStyle} nail art` : '',
      ]
        .filter(Boolean)
        .join(', ');
      return `${label}: ${f.length} ${f.shape}, ${f.finish} finish, base ${f.baseColor}${
        extras ? `, ${extras}` : ''
      }`;
    });
    return `Create a photorealistic custom manicure on ${activeHand.label.toLowerCase()} skin tone matching these five nails: ${parts.join('; ')}.`;
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Realistic Hand Preview Canvas */}
        <div className="lg:col-span-7 bg-[#1C171E] rounded-[28px] p-6 border border-white/10 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-2xl font-semibold text-[#FAF5F0]">
                Interactive 5-nail studio
              </h2>
              <p className="text-xs text-[#C4B9C7]">
                Tap any fingernail directly on the hand to customise it.
              </p>
            </div>
            <div className="flex items-center gap-1.5">
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                aria-label="Undo change"
                className="min-w-[40px] min-h-[40px] rounded-full border border-white/15 flex items-center justify-center text-[#FAF5F0] hover:border-[#D6B472] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                aria-label="Redo change"
                className="min-w-[40px] min-h-[40px] rounded-full border border-white/15 flex items-center justify-center text-[#FAF5F0] hover:border-[#D6B472] disabled:opacity-35 disabled:cursor-not-allowed cursor-pointer"
              >
                <Redo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onReset}
                aria-label="Reset design"
                className="min-h-[40px] px-3.5 rounded-full border border-white/15 text-xs font-medium text-[#FAF5F0] inline-flex items-center gap-1.5 hover:border-[#D6B472] cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                Reset
              </button>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <HandToneSelector
              selectedTone={handTone}
              onSelectTone={onChangeHandTone}
              compact
            />
            {onToggleHeroHand && (
              <div className="inline-flex rounded-full bg-[#151117] border border-white/10 p-0.5 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleHeroHand(true)}
                  className={`min-h-[30px] px-3 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    useHeroHand
                      ? 'bg-[#D6B472] text-[#19141B] font-semibold'
                      : 'text-[#C4B9C7] hover:text-[#FAF5F0]'
                  }`}
                >
                  Featured Hand
                </button>
                <button
                  type="button"
                  onClick={() => onToggleHeroHand(false)}
                  className={`min-h-[30px] px-3 rounded-full text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    !useHeroHand
                      ? 'bg-[#D6B472] text-[#19141B] font-semibold'
                      : 'text-[#C4B9C7] hover:text-[#FAF5F0]'
                  }`}
                >
                  Studio Hand
                </button>
              </div>
            )}
          </div>

          {useHeroHand ? (
            <div className="max-w-[440px] mx-auto w-full space-y-2">
              <HeroHandCustomiser
                fingers={fingers}
                handTone={handTone}
                selectedFinger={selectedFinger}
                onSelectFinger={setSelectedFinger}
                className="w-full aspect-[896/1200] rounded-2xl border border-white/10 shadow-[0_18px_40px_rgba(0,0,0,0.45)]"
              />
              <p className="text-[11px] text-center text-[#9A8E9D]">
                Hand pose stays locked — switch skin tone to recolour skin only, or tap any nail to change shape, length, colour, finish, or art.
              </p>
            </div>
          ) : (
            <RealHandPreview
              fingers={fingers}
              handTone={handTone}
              selectedFinger={selectedFinger}
              onSelectFinger={setSelectedFinger}
            />
          )}

          {notice && (
            <p className="text-xs font-medium text-[#D6B472] bg-[#151117] border border-[#D6B472]/35 rounded-2xl px-4 py-2.5">
              {notice}
            </p>
          )}

          {/* Save & Action Bar */}
          <div className="flex flex-col sm:flex-row gap-3 pt-1">
            <input
              type="text"
              value={designTitle}
              onChange={(e) => setDesignTitle(e.target.value)}
              placeholder="Name your nail set"
              aria-label="Design name"
              className="flex-1 min-h-[44px] px-4 rounded-full bg-[#151117] border border-white/12 text-sm text-[#FAF5F0] placeholder:text-[#9A8E9D] focus:border-[#D6B472] focus:outline-none"
            />
            <button
              type="button"
              onClick={async () => {
                const preview = useHeroHand
                  ? await renderHeroHandToPngDataUrl(fingers, handTone)
                  : undefined;
                onSaveDesign(designTitle.trim() || 'Custom Atelier Set', preview || undefined);
                setNotice('Saved to My Designs.');
                setTimeout(() => setNotice(null), 2400);
              }}
              className="min-h-[44px] px-5 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#E1C386] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Save className="w-3.5 h-3.5" />
              Save Design
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => onRegenerateWithAI(buildEditorSummary())}
              className="flex-1 min-h-[44px] px-4 rounded-full bg-[#2B2028] border border-[#D6B472]/50 text-[#FAF5F0] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#3A2B36] transition-colors whitespace-nowrap cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#D6B472]" />
              Regenerate With AI
            </button>
            <button
              type="button"
              onClick={onTryOn}
              className="min-h-[44px] px-4 rounded-full bg-[#F7DCE5] text-[#19141B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-white transition-colors whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              Try On Hand
            </button>
            <button
              type="button"
              onClick={handleDownloadPng}
              className="min-h-[44px] px-4 rounded-full bg-[#251F28] border border-white/15 text-[#FAF5F0] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#D6B472]/60 transition-colors whitespace-nowrap cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              Download PNG
            </button>
          </div>
        </div>

        {/* Selected Nail Controls */}
        <div className="lg:col-span-5 bg-[#1C171E] rounded-[28px] p-6 border border-white/10 space-y-5">
          <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/10">
            <div className="flex items-center gap-3">
              <div className="w-12 h-16 flex items-center justify-center rounded-2xl bg-[#151117] border border-white/10 p-1">
                <SingleNailSvg config={active} width={30} height={50} />
              </div>
              <div>
                <p className="text-xs text-[#D6B472] font-medium">Editing nail</p>
                <h3 className="font-display text-2xl font-semibold text-[#FAF5F0]">
                  {active.label} Finger
                </h3>
              </div>
            </div>
            <button
              type="button"
              onClick={applyToAll}
              className="min-h-[40px] px-3.5 rounded-full bg-[#2B2028] text-[#FAF5F0] border border-white/12 text-xs font-medium inline-flex items-center gap-1.5 hover:border-[#D6B472] transition-colors whitespace-nowrap cursor-pointer"
            >
              <CopyCheck className="w-3.5 h-3.5 text-[#D6B472]" />
              Apply to all
            </button>
          </div>

          {/* Nail Selector pills */}
          <div className="flex gap-1.5 overflow-x-auto pb-1">
            {FINGERS.map(({ key, label }) => (
              <button
                key={key}
                type="button"
                onClick={() => setSelectedFinger(key)}
                className={`min-h-[38px] px-3.5 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  selectedFinger === key
                    ? 'bg-[#D6B472] text-[#19141B] font-semibold'
                    : 'bg-[#151117] text-[#C4B9C7] hover:text-[#FAF5F0]'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          {/* Base & Tip Colours */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[#FAF5F0]">Base colour</label>
              <input
                type="color"
                value={active.baseColor}
                onChange={(e) => updateActive({ baseColor: e.target.value })}
                aria-label="Pick base colour"
                className="w-9 h-7 rounded-lg border border-white/20 cursor-pointer bg-transparent"
              />
            </div>
            <div className="flex flex-wrap gap-2">
              {CURATED_SWATCHES.map((sw) => (
                <button
                  key={sw.hex}
                  type="button"
                  onClick={() => updateActive({ baseColor: sw.hex })}
                  title={sw.name}
                  aria-label={`Set base colour to ${sw.name}`}
                  className={`w-7 h-7 rounded-full border-2 transition-transform cursor-pointer ${
                    active.baseColor.toLowerCase() === sw.hex.toLowerCase()
                      ? 'border-[#D6B472] scale-110'
                      : 'border-white/20 hover:scale-105'
                  }`}
                  style={{ backgroundColor: sw.hex }}
                />
              ))}
            </div>

            <div className="flex items-center justify-between pt-2">
              <label className="text-xs font-semibold text-[#FAF5F0]">Accent / tip colour</label>
              <input
                type="color"
                value={active.tipColor}
                onChange={(e) => updateActive({ tipColor: e.target.value })}
                aria-label="Pick accent colour"
                className="w-9 h-7 rounded-lg border border-white/20 cursor-pointer bg-transparent"
              />
            </div>
          </div>

          {/* Shape & Length */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="editor-shape" className="text-xs font-semibold text-[#FAF5F0]">
                Shape
              </label>
              <select
                id="editor-shape"
                value={active.shape}
                onChange={(e) => updateActive({ shape: e.target.value as NailShape })}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#151117] border border-white/12 text-xs text-[#FAF5F0]"
              >
                {NAIL_SHAPES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="editor-length" className="text-xs font-semibold text-[#FAF5F0]">
                Length
              </label>
              <select
                id="editor-length"
                value={active.length}
                onChange={(e) => updateActive({ length: e.target.value as NailLength })}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#151117] border border-white/12 text-xs text-[#FAF5F0]"
              >
                {NAIL_LENGTHS.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Finish & Nail Art */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="editor-finish" className="text-xs font-semibold text-[#FAF5F0]">
                Finish
              </label>
              <select
                id="editor-finish"
                value={active.finish}
                onChange={(e) => updateActive({ finish: e.target.value as NailFinish })}
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#151117] border border-white/12 text-xs text-[#FAF5F0]"
              >
                {NAIL_FINISHES.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-1.5">
              <label htmlFor="editor-art" className="text-xs font-semibold text-[#FAF5F0]">
                Nail art
              </label>
              <select
                id="editor-art"
                value={active.artStyle}
                onChange={(e) =>
                  updateActive({ artStyle: e.target.value as NailArtStyle | 'None' })
                }
                className="w-full min-h-[42px] px-3 rounded-xl bg-[#151117] border border-white/12 text-xs text-[#FAF5F0]"
              >
                <option value="None">None</option>
                {NAIL_ART_STYLES.map((a) => (
                  <option key={a} value={a}>
                    {a}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Detail Toggles */}
          <div className="grid grid-cols-3 gap-2 pt-1">
            {[
              {
                label: 'French Tip',
                active: active.hasFrenchTip,
                toggle: () => updateActive({ hasFrenchTip: !active.hasFrenchTip }),
              },
              {
                label: 'Glitter',
                active: active.hasGlitter,
                toggle: () => updateActive({ hasGlitter: !active.hasGlitter }),
              },
              {
                label: 'Rhinestones',
                active: active.hasRhinestones,
                toggle: () => updateActive({ hasRhinestones: !active.hasRhinestones }),
              },
            ].map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.toggle}
                className={`min-h-[42px] px-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  item.active
                    ? 'bg-[#F7DCE5] text-[#19141B] font-semibold'
                    : 'bg-[#151117] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
