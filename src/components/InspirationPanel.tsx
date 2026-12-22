import React, { useRef, useState } from 'react';
import { Loader2, Sparkles, UploadCloud, Wand2 } from 'lucide-react';
import type { InspirationAnalysis, NailShape } from '../types/nail.ts';
import { NAIL_SHAPES } from '../data/catalog.ts';
import { readAndValidateImageFile } from '../utils/imageTools.ts';

interface InspirationPanelProps {
  onRecreateWithAI: (params: {
    prompt: string;
    shape: NailShape;
    length: InspirationAnalysis['length'];
    finish: InspirationAnalysis['finish'];
    baseColor: string;
    tipColor: string;
    nailArt: InspirationAnalysis['nailArt'];
  }) => void;
  onLoadIntoEditor: (analysis: InspirationAnalysis) => void;
}

export const InspirationPanel: React.FC<InspirationPanelProps> = ({
  onRecreateWithAI,
  onLoadIntoEditor,
}) => {
  const inputRef = useRef<HTMLInputElement>(null);
  const [imageUrl, setImageUrl] = useState<string | null>(null);
  const [analysis, setAnalysis] = useState<InspirationAnalysis | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tweakShape, setTweakShape] = useState<NailShape>('Almond');
  const [tweakPrimary, setTweakPrimary] = useState('#F3D4DE');
  const [tweakAccent, setTweakAccent] = useState('#D6B472');
  const [decorations, setDecorations] = useState<string[]>([]);
  const [newDecoration, setNewDecoration] = useState('');

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError(null);
    setAnalysis(null);

    const validated = await readAndValidateImageFile(file);
    if (!validated.ok || !validated.dataUrl) {
      setError(validated.error || 'Unsupported file.');
      return;
    }

    setImageUrl(validated.dataUrl);
    await runAnalysis(validated.dataUrl);
  };

  const runAnalysis = async (dataUrl: string) => {
    setLoading(true);
    setError(null);
    try {
      const resp = await fetch('/api/analyze-inspiration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ image: dataUrl }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setError(json.error || 'Unable to analyse this inspiration image.');
        return;
      }
      const result: InspirationAnalysis = json.analysis;
      setAnalysis(result);
      setTweakShape(result.shape);
      setTweakPrimary(
        /^#[0-9A-Fa-f]{6}$/.test(result.primaryColor) ? result.primaryColor : '#F3D4DE'
      );
      setTweakAccent(
        /^#[0-9A-Fa-f]{6}$/.test(result.accentColor) ? result.accentColor : '#D6B472'
      );
      setDecorations(result.decorativeDetails || []);
    } catch {
      setError('Network error while analysing image. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddDecoration = () => {
    const trimmed = newDecoration.trim();
    if (!trimmed) return;
    if (!decorations.includes(trimmed)) {
      setDecorations((prev) => [...prev, trimmed]);
    }
    setNewDecoration('');
  };

  const handleRecreate = () => {
    if (!analysis) return;
    const decText =
      decorations.length > 0
        ? ` Decorations: ${decorations.join(', ')}.`
        : ' Keep clean with no extra decorations.';
    const updatedPrompt = `${analysis.recreationPrompt} Updated preferences: ${tweakShape} shape, base colour ${tweakPrimary}, accent colour ${tweakAccent}.${decText}`;
    onRecreateWithAI({
      prompt: updatedPrompt,
      shape: tweakShape,
      length: analysis.length,
      finish: analysis.finish,
      baseColor: tweakPrimary,
      tipColor: tweakAccent,
      nailArt: analysis.nailArt,
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Uploader */}
      <div className="lg:col-span-5 bg-[#1C171E] rounded-[28px] p-6 border border-white/10 space-y-5">
        <div>
          <h2 className="font-display text-2xl font-semibold text-[#FAF5F0]">
            Upload nail inspiration
          </h2>
          <p className="text-xs text-[#C4B9C7] mt-1">
            AI identifies the shape, length, colours, finish, and nail art details in JPG, PNG, or
            WEBP photos.
          </p>
        </div>

        <input
          ref={inputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={handleFileChange}
          className="hidden"
        />

        <button
          type="button"
          onClick={() => inputRef.current?.click()}
          className="w-full min-h-[240px] rounded-3xl border-2 border-dashed border-[#D6B472]/50 bg-[#151117] hover:bg-[#251F28] transition-colors flex flex-col items-center justify-center p-5 text-center cursor-pointer overflow-hidden"
        >
          {imageUrl ? (
            <img
              src={imageUrl}
              alt="Uploaded nail inspiration"
              className="w-full max-h-[300px] object-contain rounded-2xl"
            />
          ) : (
            <div className="space-y-3">
              <UploadCloud className="w-9 h-9 text-[#D6B472] mx-auto" strokeWidth={1.5} />
              <div>
                <p className="text-sm font-medium text-[#FAF5F0]">Tap to upload a nail photo</p>
                <p className="text-xs text-[#9A8E9D] mt-0.5">JPG, PNG, or WEBP up to 10 MB</p>
              </div>
            </div>
          )}
        </button>

        {imageUrl && (
          <div className="flex gap-2">
            <button
              type="button"
              onClick={() => inputRef.current?.click()}
              className="flex-1 min-h-[42px] px-4 rounded-full border border-white/15 text-xs font-medium text-[#FAF5F0] hover:border-[#D6B472] cursor-pointer"
            >
              Change Photo
            </button>
            <button
              type="button"
              onClick={() => runAnalysis(imageUrl)}
              disabled={loading}
              className="flex-1 min-h-[42px] px-4 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold disabled:opacity-60 inline-flex items-center justify-center gap-1.5 cursor-pointer"
            >
              {loading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Re-analyse
            </button>
          </div>
        )}

        {error && (
          <div className="rounded-2xl bg-[#2B2028] border border-[#E8B9C9]/35 p-3.5 text-xs text-[#F7DCE5]">
            {error}
          </div>
        )}
      </div>

      {/* AI Analysis & Customisation */}
      <div className="lg:col-span-7 bg-[#1C171E] rounded-[28px] p-6 border border-white/10 space-y-5 min-h-[340px]">
        {loading ? (
          <div className="py-20 text-center space-y-3">
            <Loader2 className="w-8 h-8 text-[#D6B472] animate-spin mx-auto" />
            <p className="font-display text-2xl font-semibold text-[#FAF5F0]">
              Analysing your inspiration...
            </p>
            <p className="text-xs text-[#C4B9C7]">
              Detecting nail shape, colour palette, finish, and nail art details.
            </p>
          </div>
        ) : !analysis ? (
          <div className="py-20 text-center space-y-3">
            <Wand2 className="w-8 h-8 text-[#D6B472] mx-auto" strokeWidth={1.5} />
            <h3 className="font-display text-2xl font-semibold text-[#FAF5F0]">
              Ready to break down your look
            </h3>
            <p className="text-sm text-[#9A8E9D] max-w-md mx-auto">
              Upload any manicure photo to inspect its exact styling blueprint, adjust colours or
              decorations, and load it directly onto real hands.
            </p>
          </div>
        ) : (
          <>
            <div className="space-y-1.5 pb-4 border-b border-white/10">
              <p className="text-xs font-medium text-[#D6B472]">
                {analysis.shape} · {analysis.length} · {analysis.finish}
              </p>
              <h3 className="font-display text-3xl font-semibold text-[#FAF5F0]">
                {analysis.title}
              </h3>
              <p className="text-sm text-[#C4B9C7] leading-relaxed">{analysis.description}</p>
            </div>

            {/* Detected Colours */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#FAF5F0]">Detected colour palette</p>
              <div className="flex flex-wrap gap-3">
                {analysis.colors.map((c, idx) => (
                  <div key={idx} className="flex items-center gap-2 text-xs text-[#C4B9C7]">
                    <span
                      className="w-6 h-6 rounded-full border border-white/25"
                      style={{ backgroundColor: c.hex }}
                    />
                    <span>{c.name}</span>
                  </div>
                ))}
              </div>
            </div>

            {/* Customise Before Recreating */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#FAF5F0]">Change shape</label>
                <select
                  value={tweakShape}
                  onChange={(e) => setTweakShape(e.target.value as NailShape)}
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
                <label className="text-xs font-semibold text-[#FAF5F0]">Base colour</label>
                <input
                  type="color"
                  value={tweakPrimary}
                  onChange={(e) => setTweakPrimary(e.target.value)}
                  className="w-full h-[42px] rounded-xl border border-white/12 bg-[#151117] px-1 cursor-pointer"
                />
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-[#FAF5F0]">Accent colour</label>
                <input
                  type="color"
                  value={tweakAccent}
                  onChange={(e) => setTweakAccent(e.target.value)}
                  className="w-full h-[42px] rounded-xl border border-white/12 bg-[#151117] px-1 cursor-pointer"
                />
              </div>
            </div>

            {/* Add / Remove Decorations */}
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#FAF5F0]">Decorative details</p>
              <div className="flex flex-wrap gap-2">
                {decorations.map((dec) => (
                  <button
                    key={dec}
                    type="button"
                    onClick={() => setDecorations((prev) => prev.filter((d) => d !== dec))}
                    className="min-h-[34px] px-3 rounded-full bg-[#2B2028] text-xs text-[#F7DCE5] border border-white/10 hover:border-[#D6B472] cursor-pointer"
                    title="Click to remove"
                  >
                    {dec} ×
                  </button>
                ))}
              </div>
              <div className="flex gap-2">
                <input
                  type="text"
                  value={newDecoration}
                  onChange={(e) => setNewDecoration(e.target.value)}
                  onKeyDown={(e) =>
                    e.key === 'Enter' && (e.preventDefault(), handleAddDecoration())
                  }
                  placeholder="Add decoration (e.g. freshwater pearls, gold leaf)"
                  className="flex-1 min-h-[40px] px-3.5 rounded-full bg-[#151117] border border-white/12 text-xs text-[#FAF5F0] placeholder:text-[#9A8E9D]"
                />
                <button
                  type="button"
                  onClick={handleAddDecoration}
                  className="min-h-[40px] px-4 rounded-full bg-[#251F28] border border-white/15 text-xs font-medium text-[#FAF5F0] hover:border-[#D6B472] cursor-pointer whitespace-nowrap"
                >
                  Add
                </button>
              </div>
            </div>

            <div className="flex flex-wrap gap-3 pt-2">
              <button
                type="button"
                onClick={handleRecreate}
                className="flex-1 min-h-[46px] px-5 rounded-full bg-[#D6B472] text-[#19141B] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#E1C386] transition-colors cursor-pointer whitespace-nowrap"
              >
                <Sparkles className="w-4 h-4" />
                Recreate With AI
              </button>
              <button
                type="button"
                onClick={() =>
                  onLoadIntoEditor({
                    ...analysis,
                    shape: tweakShape,
                    primaryColor: tweakPrimary,
                    accentColor: tweakAccent,
                    decorativeDetails: decorations,
                  })
                }
                className="min-h-[46px] px-5 rounded-full bg-[#F7DCE5] text-[#19141B] text-sm font-semibold hover:bg-white transition-colors cursor-pointer whitespace-nowrap"
              >
                Open in 5-Nail Editor
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
};
