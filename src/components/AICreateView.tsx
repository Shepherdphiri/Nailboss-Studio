import React, { useState } from 'react';
import {
  AlertCircle,
  Camera,
  Download,
  Loader2,
  Save,
  Sparkles,
} from 'lucide-react';
import type {
  FingerKey,
  FingerNailConfig,
  HandToneId,
  InspirationAnalysis,
  NailArtStyle,
  NailDesignSettings,
  NailFinish,
  NailLength,
  NailShape,
} from '../types/nail.ts';
import {
  createUniformFingers,
  CURATED_SWATCHES,
  HAND_TONE_OPTIONS,
  NAIL_ART_STYLES,
  NAIL_FINISHES,
  NAIL_LENGTHS,
  NAIL_SHAPES,
  PROMPT_STARTERS,
} from '../data/catalog.ts';
import { NailEditorPanel } from './NailEditorPanel.tsx';
import { InspirationPanel } from './InspirationPanel.tsx';
import { AssistantPanel } from './AssistantPanel.tsx';
import { HandToneSelector, RealHandPreview } from './RealHandPreview.tsx';
import { HeroHandCustomiser } from './HeroHandCustomiser.tsx';
import { downloadDataUrl, renderRealHandNailSetToPngDataUrl } from '../utils/imageTools.ts';
import { renderHeroHandToPngDataUrl } from '../data/heroHand.ts';

export type CreateStudioTab = 'generator' | 'editor' | 'inspiration' | 'assistant';

interface AICreateViewProps {
  activeTab: CreateStudioTab;
  onChangeTab: (tab: CreateStudioTab) => void;
  settings: NailDesignSettings;
  onChangeSettings: (next: NailDesignSettings) => void;
  fingers: Record<FingerKey, FingerNailConfig>;
  onChangeFingers: (next: Record<FingerKey, FingerNailConfig>) => void;
  handTone: HandToneId;
  onChangeHandTone: (tone: HandToneId) => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onResetFingers: () => void;
  onSaveDesign: (params: {
    title: string;
    imageUrl?: string;
    source: 'ai-generated' | 'studio-custom' | 'inspiration';
    promptOverride?: string;
  }) => void;
  onSendToTryOn: (imageUrl?: string) => void;
  useHeroHand?: boolean;
  onToggleHeroHand?: (useHero: boolean) => void;
}

export const AICreateView: React.FC<AICreateViewProps> = ({
  activeTab,
  onChangeTab,
  settings,
  onChangeSettings,
  fingers,
  onChangeFingers,
  handTone,
  onChangeHandTone,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
  onResetFingers,
  onSaveDesign,
  onSendToTryOn,
  useHeroHand = false,
  onToggleHeroHand,
}) => {
  const [variations, setVariations] = useState(2);
  const [generating, setGenerating] = useState(false);
  const [refining, setRefining] = useState(false);
  const [generatedImages, setGeneratedImages] = useState<
    Array<{ dataUrl: string; variationLabel: string }>
  >([]);
  const [genError, setGenError] = useState<{
    message: string;
    requiresPaidKey?: boolean;
  } | null>(null);
  const [saveNotice, setSaveNotice] = useState<string | null>(null);

  const activeHand = HAND_TONE_OPTIONS.find((t) => t.id === handTone) ?? HAND_TONE_OPTIONS[0];

  const syncFingersFromSettings = (s: NailDesignSettings) => {
    onChangeFingers(
      createUniformFingers({
        shape: s.shape,
        length: s.length,
        finish: s.finish,
        baseColor: s.baseColor,
        tipColor: s.tipColor,
        hasFrenchTip: s.nailArt.includes('French Tips'),
        hasGlitter: s.finish === 'Glitter',
        hasRhinestones: s.nailArt.includes('Rhinestones'),
        artStyle:
          s.nailArt.find((a) => a !== 'French Tips') ||
          (s.nailArt.includes('French Tips') ? 'French Tips' : 'None'),
      })
    );
  };

  const toggleNailArt = (style: NailArtStyle) => {
    const exists = settings.nailArt.includes(style);
    const nextArt = exists
      ? settings.nailArt.filter((a) => a !== style)
      : [...settings.nailArt, style];
    const next = { ...settings, nailArt: nextArt };
    onChangeSettings(next);
    syncFingersFromSettings(next);
  };

  const runGeneration = async (overrideSettings?: Partial<NailDesignSettings>) => {
    const merged: NailDesignSettings = {
      ...settings,
      ...overrideSettings,
    };
    setGenerating(true);
    setGenError(null);
    setSaveNotice(null);

    try {
      const resp = await fetch('/api/generate-nail-image', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: `${merged.prompt} Model hand skin tone: ${activeHand.label}.`,
          shape: merged.shape,
          length: merged.length,
          finish: merged.finish,
          baseColor: merged.baseColor,
          tipColor: merged.tipColor,
          nailArt: merged.nailArt,
          variations,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setGenError({
          message: json.error || 'Could not generate nail designs right now.',
          requiresPaidKey: Boolean(json.requiresPaidKey),
        });
        return;
      }
      setGeneratedImages(json.images || []);
    } catch {
      setGenError({
        message: 'Network error while generating nail designs. Please try again.',
      });
    } finally {
      setGenerating(false);
    }
  };

  const handleRefinePrompt = async () => {
    if (!settings.prompt.trim() || refining) return;
    setRefining(true);
    try {
      const resp = await fetch('/api/refine-prompt', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          description: `${settings.prompt} (${settings.length} ${settings.shape}, ${settings.finish}, base ${settings.baseColor}, accent ${settings.tipColor}, art: ${settings.nailArt.join(', ')}, hand tone: ${activeHand.label})`,
        }),
      });
      const json = await resp.json();
      if (resp.ok && json.refinedPrompt) {
        onChangeSettings({ ...settings, prompt: json.refinedPrompt });
      }
    } catch {
      // Leave prompt intact on error
    } finally {
      setRefining(false);
    }
  };

  const handleLoadInspirationIntoEditor = (analysis: InspirationAnalysis) => {
    const nextSettings: NailDesignSettings = {
      shape: analysis.shape,
      length: analysis.length,
      finish: analysis.finish,
      baseColor: /^#[0-9A-Fa-f]{6}$/.test(analysis.primaryColor)
        ? analysis.primaryColor
        : '#F3D4DE',
      tipColor: /^#[0-9A-Fa-f]{6}$/.test(analysis.accentColor)
        ? analysis.accentColor
        : '#D6B472',
      nailArt: analysis.nailArt,
      prompt: analysis.recreationPrompt,
    };
    onChangeSettings(nextSettings);
    syncFingersFromSettings(nextSettings);
    onChangeTab('editor');
  };

  const tabs: Array<{ id: CreateStudioTab; label: string }> = [
    { id: 'generator', label: 'AI Generator' },
    { id: 'editor', label: '5-Nail Editor' },
    { id: 'inspiration', label: 'Inspiration Upload' },
    { id: 'assistant', label: 'AI Assistant' },
  ];

  return (
    <div className="space-y-6 pb-12">
      <header className="space-y-2">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D6B472]">
          Creative Workspace
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold text-[#FAF5F0]">
          AI Create Studio
        </h1>
        <p className="text-sm text-[#C4B9C7] max-w-2xl">
          Design on real hands across diverse skin tones, fine-tune all five nails individually,
          analyse inspiration photos, or collaborate with the AI nail assistant.
        </p>
      </header>

      {/* Sub-navigation Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-1">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => onChangeTab(tab.id)}
            className={`min-h-[42px] px-5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
              activeTab === tab.id
                ? 'bg-[#D6B472] text-[#19141B] font-semibold'
                : 'bg-[#1C171E] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50 hover:text-[#FAF5F0]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* TAB 1: AI Generator */}
      {activeTab === 'generator' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Controls Column */}
          <div className="lg:col-span-6 bg-[#1C171E] rounded-[28px] p-6 border border-white/10 space-y-5">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor="ai-prompt" className="text-sm font-semibold text-[#FAF5F0]">
                  Describe your nail design
                </label>
                <button
                  type="button"
                  onClick={handleRefinePrompt}
                  disabled={refining || !settings.prompt.trim()}
                  className="text-xs font-medium text-[#D6B472] hover:text-[#FAF5F0] disabled:opacity-45 cursor-pointer"
                >
                  {refining ? 'Refining...' : 'Polish prompt with AI'}
                </button>
              </div>
              <textarea
                id="ai-prompt"
                rows={4}
                value={settings.prompt}
                onChange={(e) => onChangeSettings({ ...settings, prompt: e.target.value })}
                placeholder="Create long almond-shaped nails with a nude pink base, gold French tips, pearls, and subtle glitter."
                className="w-full rounded-2xl bg-[#151117] border border-white/12 p-4 text-sm text-[#FAF5F0] placeholder:text-[#9A8E9D] focus:border-[#D6B472] focus:outline-none resize-none"
              />
              <div className="flex flex-wrap gap-1.5">
                {PROMPT_STARTERS.slice(0, 2).map((p, idx) => (
                  <button
                    key={idx}
                    type="button"
                    onClick={() => onChangeSettings({ ...settings, prompt: p })}
                    className="text-[11px] text-[#C4B9C7] bg-[#251F28] border border-white/10 rounded-full px-3 py-1 hover:border-[#D6B472]/50 cursor-pointer text-left"
                  >
                    Try example {idx + 1}
                  </button>
                ))}
              </div>
            </div>

            {/* Shape */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#FAF5F0]">Nail shape</p>
              <div className="flex flex-wrap gap-1.5">
                {NAIL_SHAPES.map((shape: NailShape) => (
                  <button
                    key={shape}
                    type="button"
                    onClick={() => {
                      const next = { ...settings, shape };
                      onChangeSettings(next);
                      syncFingersFromSettings(next);
                    }}
                    className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      settings.shape === shape
                        ? 'bg-[#D6B472] text-[#19141B] font-semibold'
                        : 'bg-[#151117] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50'
                    }`}
                  >
                    {shape}
                  </button>
                ))}
              </div>
            </div>

            {/* Length */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#FAF5F0]">Nail length</p>
              <div className="flex flex-wrap gap-1.5">
                {NAIL_LENGTHS.map((length: NailLength) => (
                  <button
                    key={length}
                    type="button"
                    onClick={() => {
                      const next = { ...settings, length };
                      onChangeSettings(next);
                      syncFingersFromSettings(next);
                    }}
                    className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      settings.length === length
                        ? 'bg-[#D6B472] text-[#19141B] font-semibold'
                        : 'bg-[#151117] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50'
                    }`}
                  >
                    {length}
                  </button>
                ))}
              </div>
            </div>

            {/* Finish */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#FAF5F0]">Finish</p>
              <div className="flex flex-wrap gap-1.5">
                {NAIL_FINISHES.map((finish: NailFinish) => (
                  <button
                    key={finish}
                    type="button"
                    onClick={() => {
                      const next = { ...settings, finish };
                      onChangeSettings(next);
                      syncFingersFromSettings(next);
                    }}
                    className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      settings.finish === finish
                        ? 'bg-[#D6B472] text-[#19141B] font-semibold'
                        : 'bg-[#151117] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50'
                    }`}
                  >
                    {finish}
                  </button>
                ))}
              </div>
            </div>

            {/* Nail Art */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#FAF5F0]">Nail art</p>
              <div className="flex flex-wrap gap-1.5">
                {NAIL_ART_STYLES.map((art) => (
                  <button
                    key={art}
                    type="button"
                    onClick={() => toggleNailArt(art)}
                    className={`min-h-[36px] px-3.5 rounded-full text-xs font-medium cursor-pointer transition-colors ${
                      settings.nailArt.includes(art)
                        ? 'bg-[#F7DCE5] text-[#19141B] font-semibold'
                        : 'bg-[#151117] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50'
                    }`}
                  >
                    {art}
                  </button>
                ))}
              </div>
            </div>

            {/* Custom Colour Pickers */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-1">
              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#FAF5F0]">Base colour</span>
                  <input
                    type="color"
                    aria-label="Custom base colour"
                    value={settings.baseColor}
                    onChange={(e) => {
                      const next = { ...settings, baseColor: e.target.value };
                      onChangeSettings(next);
                      syncFingersFromSettings(next);
                    }}
                    className="w-9 h-7 rounded-lg border border-white/20 cursor-pointer bg-transparent"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CURATED_SWATCHES.slice(0, 6).map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => {
                        const next = { ...settings, baseColor: sw.hex };
                        onChangeSettings(next);
                        syncFingersFromSettings(next);
                      }}
                      title={sw.name}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        settings.baseColor.toLowerCase() === sw.hex.toLowerCase()
                          ? 'border-[#D6B472] scale-110'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="text-xs font-semibold text-[#FAF5F0]">Tip / accent colour</span>
                  <input
                    type="color"
                    aria-label="Custom accent colour"
                    value={settings.tipColor}
                    onChange={(e) => {
                      const next = { ...settings, tipColor: e.target.value };
                      onChangeSettings(next);
                      syncFingersFromSettings(next);
                    }}
                    className="w-9 h-7 rounded-lg border border-white/20 cursor-pointer bg-transparent"
                  />
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {CURATED_SWATCHES.slice(4, 10).map((sw) => (
                    <button
                      key={sw.hex}
                      type="button"
                      onClick={() => {
                        const next = { ...settings, tipColor: sw.hex };
                        onChangeSettings(next);
                        syncFingersFromSettings(next);
                      }}
                      title={sw.name}
                      className={`w-6 h-6 rounded-full border-2 cursor-pointer ${
                        settings.tipColor.toLowerCase() === sw.hex.toLowerCase()
                          ? 'border-[#D6B472] scale-110'
                          : 'border-white/20'
                      }`}
                      style={{ backgroundColor: sw.hex }}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* Variations + Generate Button */}
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2 border-t border-white/10">
              <div className="flex items-center gap-2 text-xs text-[#C4B9C7]">
                <span>Variations:</span>
                {[1, 2, 3, 4].map((num) => (
                  <button
                    key={num}
                    type="button"
                    onClick={() => setVariations(num)}
                    className={`w-8 h-8 rounded-full text-xs font-semibold cursor-pointer ${
                      variations === num
                        ? 'bg-[#D6B472] text-[#19141B]'
                        : 'bg-[#151117] text-[#C4B9C7] border border-white/10'
                    }`}
                  >
                    {num}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={() => runGeneration()}
                disabled={generating}
                className="min-h-[48px] px-7 rounded-full bg-[#D6B472] text-[#19141B] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#E1C386] disabled:opacity-60 transition-colors cursor-pointer whitespace-nowrap"
              >
                {generating ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Sparkles className="w-4 h-4" />
                )}
                {generating ? 'Generating...' : 'Generate With AI'}
              </button>
            </div>
          </div>

          {/* Live Real-Hand Blueprint Preview & AI Results */}
          <div className="lg:col-span-6 space-y-5">
            {genError && (
              <div className="rounded-3xl bg-[#2B2028] border border-[#E8B9C9]/35 p-5 space-y-3">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-[#F29CB4] shrink-0 mt-0.5" />
                  <div className="space-y-1">
                    <p className="text-sm font-semibold text-[#FAF5F0]">
                      {genError.requiresPaidKey
                        ? 'AI image generation needs a billing-enabled key'
                        : 'Generation notice'}
                    </p>
                    <p className="text-xs text-[#C4B9C7] leading-relaxed">{genError.message}</p>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 pl-8">
                  <button
                    type="button"
                    onClick={() => onChangeTab('editor')}
                    className="min-h-[38px] px-4 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold cursor-pointer"
                  >
                    Open 5-Nail Editor
                  </button>
                  <button
                    type="button"
                    onClick={() => onChangeTab('assistant')}
                    className="min-h-[38px] px-4 rounded-full bg-[#251F28] text-[#FAF5F0] text-xs font-medium border border-white/15 cursor-pointer"
                  >
                    Ask AI Assistant
                  </button>
                </div>
              </div>
            )}

            {generating ? (
              <div className="bg-[#1C171E] rounded-[28px] p-12 border border-white/10 text-center space-y-4">
                <Loader2 className="w-9 h-9 text-[#D6B472] animate-spin mx-auto" />
                <h2 className="font-display text-3xl font-semibold text-[#FAF5F0]">
                  Crafting {variations} bespoke {variations === 1 ? 'design' : 'designs'}...
                </h2>
                <p className="text-sm text-[#C4B9C7] max-w-sm mx-auto">
                  Rendering your {settings.length.toLowerCase()} {settings.shape.toLowerCase()} manicure on {activeHand.label.toLowerCase()} skin tone.
                </p>
              </div>
            ) : generatedImages.length > 0 ? (
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="font-display text-2xl font-semibold text-[#FAF5F0]">
                    Generated variations
                  </h2>
                  <button
                    type="button"
                    onClick={() => runGeneration()}
                    className="text-xs font-medium text-[#D6B472] hover:text-[#FAF5F0] cursor-pointer"
                  >
                    Regenerate
                  </button>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {generatedImages.map((img, idx) => (
                    <div
                      key={idx}
                      className="bg-[#1C171E] rounded-3xl overflow-hidden border border-white/10"
                    >
                      <img
                        src={img.dataUrl}
                        alt={`AI generated nail design ${img.variationLabel}`}
                        className="w-full aspect-square object-cover"
                      />
                      <div className="p-3.5 flex items-center justify-between gap-2">
                        <span className="text-xs font-medium text-[#C4B9C7]">
                          {img.variationLabel}
                        </span>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              onSaveDesign({
                                title: `${settings.shape} ${settings.finish} Look`,
                                imageUrl: img.dataUrl,
                                source: 'ai-generated',
                              });
                              setSaveNotice(`Saved ${img.variationLabel} to My Designs.`);
                              setTimeout(() => setSaveNotice(null), 2400);
                            }}
                            aria-label="Save generated design"
                            className="min-w-[36px] min-h-[36px] rounded-full hover:bg-[#251F28] flex items-center justify-center text-[#FAF5F0] cursor-pointer"
                          >
                            <Save className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() =>
                              downloadDataUrl(img.dataUrl, `nailboss-ai-${idx + 1}.png`)
                            }
                            aria-label="Download image"
                            className="min-w-[36px] min-h-[36px] rounded-full hover:bg-[#251F28] flex items-center justify-center text-[#FAF5F0] cursor-pointer"
                          >
                            <Download className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onSendToTryOn(img.dataUrl)}
                            aria-label="Try on hand"
                            className="min-w-[36px] min-h-[36px] rounded-full bg-[#2B2028] hover:bg-[#3A2B36] flex items-center justify-center text-[#F7DCE5] cursor-pointer"
                          >
                            <Camera className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : (
              <div className="bg-[#1C171E] rounded-[28px] p-6 border border-white/10 space-y-5">
                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-semibold text-[#FAF5F0]">
                    Live blueprint preview
                  </h2>
                  <p className="text-xs text-[#C4B9C7]">
                    Real-hand preview updates instantly as you change shape, length, finish, colours, nail art, or skin tone.
                  </p>
                </div>

                {/* Diverse Hand Tone Selector & Hand Lock Mode */}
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

                {/* Photorealistic Real-Hand Overlay or Pose-Locked Featured Hand */}
                {useHeroHand ? (
                  <div className="max-w-[380px] mx-auto w-full">
                    <HeroHandCustomiser
                      fingers={fingers}
                      handTone={handTone}
                      showHighlights={false}
                      className="w-full aspect-[896/1200] rounded-2xl border border-white/10"
                    />
                  </div>
                ) : (
                  <RealHandPreview fingers={fingers} handTone={handTone} />
                )}

                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={async () => {
                      const preview = useHeroHand
                        ? await renderHeroHandToPngDataUrl(fingers, handTone)
                        : undefined;
                      onSaveDesign({
                        title: `${settings.shape} ${settings.finish} Blueprint`,
                        imageUrl: preview || undefined,
                        source: 'studio-custom',
                      });
                      setSaveNotice('Blueprint saved to My Designs.');
                      setTimeout(() => setSaveNotice(null), 2400);
                    }}
                    className="flex-1 min-h-[44px] px-4 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#E1C386] cursor-pointer whitespace-nowrap"
                  >
                    <Save className="w-3.5 h-3.5" />
                    Save Blueprint
                  </button>
                  <button
                    type="button"
                    onClick={async () => {
                      const png = useHeroHand
                        ? await renderHeroHandToPngDataUrl(fingers, handTone)
                        : await renderRealHandNailSetToPngDataUrl(activeHand, fingers);
                      if (png) downloadDataUrl(png, `nailboss-${handTone}-blueprint.png`);
                    }}
                    className="min-h-[44px] px-4 rounded-full bg-[#251F28] border border-white/15 text-[#FAF5F0] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#D6B472]/60 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-3.5 h-3.5" />
                    PNG
                  </button>
                  <button
                    type="button"
                    onClick={() => onSendToTryOn()}
                    className="min-h-[44px] px-4 rounded-full bg-[#F7DCE5] text-[#19141B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-white cursor-pointer whitespace-nowrap"
                  >
                    <Camera className="w-3.5 h-3.5" />
                    Try On
                  </button>
                </div>
              </div>
            )}

            {saveNotice && (
              <p className="text-xs font-medium text-[#D6B472] bg-[#1C171E] border border-[#D6B472]/40 rounded-2xl px-4 py-3">
                {saveNotice}
              </p>
            )}
          </div>
        </div>
      )}

      {/* TAB 2: 5-Nail Interactive Editor */}
      {activeTab === 'editor' && (
        <NailEditorPanel
          fingers={fingers}
          handTone={handTone}
          onChangeHandTone={onChangeHandTone}
          onChangeFingers={onChangeFingers}
          canUndo={canUndo}
          canRedo={canRedo}
          onUndo={onUndo}
          onRedo={onRedo}
          onReset={onResetFingers}
          onSaveDesign={(title, previewImageUrl) =>
            onSaveDesign({ title, imageUrl: previewImageUrl, source: 'studio-custom' })
          }
          onTryOn={() => onSendToTryOn()}
          useHeroHand={useHeroHand}
          onToggleHeroHand={onToggleHeroHand}
          onRegenerateWithAI={(summary) => {
            onChangeSettings({ ...settings, prompt: summary });
            onChangeTab('generator');
            runGeneration({ prompt: summary });
          }}
        />
      )}

      {/* TAB 3: Inspiration Image Upload */}
      {activeTab === 'inspiration' && (
        <InspirationPanel
          onLoadIntoEditor={handleLoadInspirationIntoEditor}
          onRecreateWithAI={(params) => {
            const nextSettings: NailDesignSettings = {
              shape: params.shape,
              length: params.length,
              finish: params.finish,
              baseColor: params.baseColor,
              tipColor: params.tipColor,
              nailArt: params.nailArt,
              prompt: params.prompt,
            };
            onChangeSettings(nextSettings);
            syncFingersFromSettings(nextSettings);
            onChangeTab('generator');
            runGeneration(nextSettings);
          }}
        />
      )}

      {/* TAB 4: Conversational AI Nail Assistant */}
      {activeTab === 'assistant' && (
        <AssistantPanel
          currentSettings={settings}
          onApplySettings={(patch) => {
            const next = { ...settings, ...patch };
            onChangeSettings(next);
            syncFingersFromSettings(next);
          }}
          onGenerateMyDesign={(prompt, suggested) => {
            const next: NailDesignSettings = {
              ...settings,
              ...(suggested || {}),
              prompt,
            };
            onChangeSettings(next);
            syncFingersFromSettings(next);
            onChangeTab('generator');
            runGeneration(next);
          }}
        />
      )}
    </div>
  );
};
