import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  Download,
  FlipHorizontal2,
  Loader2,
  Monitor,
  Move,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  UploadCloud,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import type {
  FingerAnchor,
  FingerKey,
  FingerNailConfig,
  HandToneId,
  NailDesignSettings,
  NailLength,
  NailShape,
  SavedDesign,
} from '../types/nail.ts';
import {
  EXPLORE_INSPIRATION,
  FINGERS,
  getCameraGuideAnchors,
  HAND_GUIDE_IMAGE_URL,
  HAND_TONE_OPTIONS,
  NAIL_LENGTHS,
  NAIL_SHAPES,
} from '../data/catalog.ts';
import { HandSetPreview } from './NailSvgPreview.tsx';
import { HeroHandCustomiser } from './HeroHandCustomiser.tsx';
import { HandToneSelector, RealHandPreview } from './RealHandPreview.tsx';
import { renderHeroHandToPngDataUrl } from '../data/heroHand.ts';
import {
  downloadDataUrl,
  drawNailPathOnCanvas,
  isMobileCameraDevice,
  readAndValidateImageFile,
  renderRealHandNailSetToPngDataUrl,
} from '../utils/imageTools.ts';

interface VirtualTryOnViewProps {
  settings: NailDesignSettings;
  fingers: Record<FingerKey, FingerNailConfig>;
  savedDesigns: SavedDesign[];
  referenceImageUrl?: string | null;
  handTone: HandToneId;
  onChangeHandTone: (tone: HandToneId) => void;
  onChangeSettings: (next: NailDesignSettings) => void;
  useHeroHand?: boolean;
  onToggleHeroHand?: (useHero: boolean) => void;
}

export const VirtualTryOnView: React.FC<VirtualTryOnViewProps> = ({
  settings,
  fingers,
  savedDesigns,
  referenceImageUrl = null,
  handTone,
  onChangeHandTone,
  onChangeSettings,
  useHeroHand = false,
  onToggleHeroHand,
}) => {
  const fileRef = useRef<HTMLInputElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const streamRef = useRef<MediaStream | null>(null);

  const [isMobile, setIsMobile] = useState<boolean>(() => isMobileCameraDevice());
  const [cameraOpen, setCameraOpen] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);
  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [guideFlippedLeft, setGuideFlippedLeft] = useState(false);

  const [handPhoto, setHandPhoto] = useState<string | null>(null);
  const [photoFromGuide, setPhotoFromGuide] = useState(false);
  const [capturedGuideFlipped, setCapturedGuideFlipped] = useState(false);
  const [guideOffset, setGuideOffset] = useState({ x: 0, y: 0, scale: 1 });
  const [showFitControls, setShowFitControls] = useState(false);

  const [resultPhoto, setResultPhoto] = useState<string | null>(null);
  const [selectedRefImage, setSelectedRefImage] = useState<string | null>(referenceImageUrl);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<{ message: string; requiresPaidKey?: boolean } | null>(null);
  const [comparePct, setComparePct] = useState(50);
  const [zoom, setZoom] = useState(1);

  // Manual overlay controls for custom uploaded photos (non-guided uploads)
  const [showOverlayMode, setShowOverlayMode] = useState(false);
  const [overlayPos, setOverlayPos] = useState({ x: 50, y: 36 });
  const [overlayScale, setOverlayScale] = useState(0.85);
  const [overlayRotate, setOverlayRotate] = useState(0);
  const [overlayOpacity, setOverlayOpacity] = useState(0.88);
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef<HTMLDivElement>(null);

  const activeHand = HAND_TONE_OPTIONS.find((t) => t.id === handTone) ?? HAND_TONE_OPTIONS[0];

  useEffect(() => {
    const handleResize = () => setIsMobile(isMobileCameraDevice());
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  const stopCamera = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setCameraOpen(false);
    setCameraStarting(false);
  }, []);

  useEffect(() => {
    return () => {
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }
    };
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user' = facingMode) => {
      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        setError({
          message:
            'Camera access is not available on this browser. Please upload a photo or use one of the predefined studio hand models.',
        });
        return;
      }

      // Clean up any existing stream before switching cameras
      if (streamRef.current) {
        streamRef.current.getTracks().forEach((track) => track.stop());
        streamRef.current = null;
      }

      setError(null);
      setCameraStarting(true);
      setCameraOpen(true);

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: { ideal: mode },
            width: { ideal: 1200 },
            height: { ideal: 896 },
          },
          audio: false,
        });
        streamRef.current = stream;
        if (videoRef.current) {
          videoRef.current.srcObject = stream;
          await videoRef.current.play().catch(() => {});
        }
      } catch {
        setCameraOpen(false);
        setError({
          message:
            'Camera permission was denied or unavailable. You can allow camera access in your browser settings, upload a photo, or choose a predefined hand model.',
        });
      } finally {
        setCameraStarting(false);
      }
    },
    [facingMode]
  );

  const handleToggleFacingMode = () => {
    const next = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(next);
    if (cameraOpen) {
      void startCamera(next);
    }
  };

  const handleCapturePhoto = () => {
    const video = videoRef.current;
    if (!video || !video.videoWidth || !video.videoHeight) return;

    // Exact 1200x896 center crop matching the live viewfinder and guide outline proportions
    const targetW = 1200;
    const targetH = 896;
    const targetAspect = targetW / targetH;
    const srcW = video.videoWidth;
    const srcH = video.videoHeight;
    const srcAspect = srcW / srcH;

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;
    if (srcAspect > targetAspect) {
      sw = srcH * targetAspect;
      sx = (srcW - sw) / 2;
    } else {
      sh = srcW / targetAspect;
      sy = (srcH - sh) / 2;
    }

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    if (facingMode === 'user') {
      ctx.translate(targetW, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(video, sx, sy, sw, sh, 0, 0, targetW, targetH);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.92);
    stopCamera();
    setResultPhoto(null);
    setShowOverlayMode(false);
    setHandPhoto(dataUrl);
    setPhotoFromGuide(true);
    setCapturedGuideFlipped(guideFlippedLeft);
    setGuideOffset({ x: 0, y: 0, scale: 1 });
    setShowFitControls(true);
    setZoom(1);
  };

  const adjustedGuideAnchors = useMemo<Record<FingerKey, FingerAnchor> | null>(() => {
    if (!photoFromGuide) return null;
    const base = getCameraGuideAnchors(capturedGuideFlipped);
    const pivotX = 50;
    const pivotY = 44;
    return FINGERS.reduce((acc, { key }) => {
      const a = base[key];
      acc[key] = {
        cx: Number((pivotX + (a.cx - pivotX) * guideOffset.scale + guideOffset.x).toFixed(2)),
        cuticleY: Number((pivotY + (a.cuticleY - pivotY) * guideOffset.scale + guideOffset.y).toFixed(2)),
        width: Number((a.width * guideOffset.scale).toFixed(2)),
        bedLen: Number((a.bedLen * guideOffset.scale).toFixed(2)),
        rot: a.rot,
      };
      return acc;
    }, {} as Record<FingerKey, FingerAnchor>);
  }, [photoFromGuide, capturedGuideFlipped, guideOffset]);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    stopCamera();
    setError(null);
    setResultPhoto(null);
    const res = await readAndValidateImageFile(file);
    if (!res.ok || !res.dataUrl) {
      setError({ message: res.error || 'Could not read image file.' });
      return;
    }
    setHandPhoto(res.dataUrl);
    setPhotoFromGuide(false);
    setShowFitControls(false);
  };

  const handleRunAITryOn = async () => {
    if (!handPhoto) {
      setError({
        message: isMobile
          ? 'Take or upload a hand photo to run AI image editing, or preview on any studio hand tone.'
          : 'Choose a studio hand tone below, or upload a saved hand photo to run AI image editing.',
      });
      return;
    }

    setLoading(true);
    setError(null);
    setShowOverlayMode(false);

    try {
      const resp = await fetch('/api/virtual-try-on', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          handImage: handPhoto,
          designImage: selectedRefImage?.startsWith('data:image/') ? selectedRefImage : undefined,
          shape: settings.shape,
          length: settings.length,
          finish: settings.finish,
          baseColor: settings.baseColor,
          tipColor: settings.tipColor,
          nailArt: settings.nailArt,
          designDescription: settings.prompt,
        }),
      });
      const json = await resp.json();
      if (!resp.ok) {
        setError({
          message:
            json.error ||
            'AI image editing could not preserve your hand cleanly. Try a well-lit photo with fingers relaxed.',
          requiresPaidKey: Boolean(json.requiresPaidKey),
        });
        return;
      }
      setResultPhoto(json.resultImage);
      setComparePct(50);
    } catch {
      setError({
        message: 'Network error during virtual try-on. Please try again.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragging || !stageRef.current) return;
    const rect = stageRef.current.getBoundingClientRect();
    const x = Math.min(92, Math.max(8, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.min(92, Math.max(8, ((e.clientY - rect.top) / rect.height) * 100));
    setOverlayPos({ x, y });
  };

  const handleDownloadOverlayComposite = () => {
    if (!handPhoto) return;
    const img = new Image();
    img.onload = () => {
      const canvas = document.createElement('canvas');
      canvas.width = img.width;
      canvas.height = img.height;
      const ctx = canvas.getContext('2d');
      if (!ctx) return;

      ctx.drawImage(img, 0, 0);

      const cx = (overlayPos.x / 100) * canvas.width;
      const cy = (overlayPos.y / 100) * canvas.height;
      const baseUnit = Math.min(canvas.width, canvas.height) * 0.08 * overlayScale;

      ctx.save();
      ctx.translate(cx, cy);
      ctx.rotate((overlayRotate * Math.PI) / 180);
      ctx.globalAlpha = overlayOpacity;

      const nailOffsets = [
        { key: 'thumb' as FingerKey, dx: -baseUnit * 2.2, dy: baseUnit * 0.7, w: baseUnit * 0.7, h: baseUnit * 1.15 },
        { key: 'index' as FingerKey, dx: -baseUnit * 1.1, dy: baseUnit * 0.1, w: baseUnit * 0.66, h: baseUnit * 1.28 },
        { key: 'middle' as FingerKey, dx: 0, dy: 0, w: baseUnit * 0.7, h: baseUnit * 1.38 },
        { key: 'ring' as FingerKey, dx: baseUnit * 1.1, dy: baseUnit * 0.12, w: baseUnit * 0.64, h: baseUnit * 1.25 },
        { key: 'pinky' as FingerKey, dx: baseUnit * 2.05, dy: baseUnit * 0.6, w: baseUnit * 0.54, h: baseUnit * 1.0 },
      ];

      for (const n of nailOffsets) {
        const cfg = fingers[n.key];
        ctx.save();
        ctx.translate(n.dx, n.dy);
        drawNailPathOnCanvas(ctx, settings.shape, n.w, n.h);
        ctx.fillStyle = cfg.baseColor;
        ctx.fill();
        if (cfg.hasFrenchTip) {
          ctx.clip();
          ctx.fillStyle = cfg.tipColor;
          ctx.fillRect(-n.w, 0, n.w * 2, n.h * 0.25);
        }
        ctx.restore();
      }
      ctx.restore();

      downloadDataUrl(canvas.toDataURL('image/png'), 'nailboss-tryon-preview.png');
    };
    img.src = handPhoto;
  };

  const handleDownloadActivePreview = async () => {
    if (handPhoto && photoFromGuide && adjustedGuideAnchors) {
      const png = await renderRealHandNailSetToPngDataUrl(
        {
          ...activeHand,
          imageUrl: handPhoto,
          anchors: adjustedGuideAnchors,
        },
        fingers
      );
      if (png) downloadDataUrl(png, 'nailboss-camera-tryon.png');
      return;
    }

    const png = useHeroHand
      ? await renderHeroHandToPngDataUrl(fingers, handTone)
      : await renderRealHandNailSetToPngDataUrl(activeHand, fingers);
    if (png) downloadDataUrl(png, `nailboss-${handTone}-tryon.png`);
  };

  return (
    <div className="space-y-6 pb-12">
      <header className="space-y-2">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D6B472]">
          Virtual Studio
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold text-[#FAF5F0]">
          Virtual Nail Try-On
        </h1>
        <p className="text-sm text-[#C4B9C7] max-w-2xl">
          {isMobile
            ? 'Snap a photo of your hand using the guided outline, upload one from your gallery, or preview directly on five proportionally matched skin-tone hands.'
            : 'Choose your skin tone on the predefined studio hand model for instant, proportionally matched nail previews.'}
        </p>
      </header>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Controls Column */}
        <div className="lg:col-span-5 bg-[#1C171E] rounded-[28px] p-6 border border-white/10 space-y-5">
          {/* Desktop clarity notice */}
          {!isMobile && (
            <div className="rounded-2xl bg-[#151117] border border-[#D6B472]/30 p-3.5 flex items-start gap-2.5 text-xs">
              <Monitor className="w-4 h-4 text-[#D6B472] shrink-0 mt-0.5" />
              <p className="text-[#C4B9C7] leading-relaxed">
                <span className="font-semibold text-[#FAF5F0]">Desktop mode:</span> Using the
                predefined proportional hand model — simply pick your skin color below. Guided
                camera capture is available on mobile phones.
              </p>
            </div>
          )}

          {/* Diverse Studio Hand Selector */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#FAF5F0]">
              {isMobile ? '1. Choose a studio skin tone' : '1. Choose your skin color'}
            </p>
            <HandToneSelector
              selectedTone={handTone}
              onSelectTone={(tone) => {
                stopCamera();
                onChangeHandTone(tone);
                setHandPhoto(null);
                setPhotoFromGuide(false);
                setShowFitControls(false);
                setResultPhoto(null);
              }}
              compact
            />
          </div>

          {/* Mobile Guided Camera + Optional Upload */}
          <div className="space-y-2">
            <input
              ref={fileRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleUpload}
              className="hidden"
            />

            {isMobile ? (
              <>
                <p className="text-xs font-semibold text-[#FAF5F0]">
                  Or capture your real hand with the guide
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (cameraOpen) {
                      stopCamera();
                    } else {
                      void startCamera(facingMode);
                    }
                  }}
                  className="w-full min-h-[48px] px-4 rounded-2xl bg-[#D6B472] text-[#19141B] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#E1C386] transition-colors cursor-pointer"
                >
                  <Camera className="w-4 h-4" />
                  {cameraOpen ? 'Close Guided Camera' : 'Take Hand Photo (Guided Camera)'}
                </button>
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full min-h-[44px] px-4 rounded-2xl bg-[#151117] border border-dashed border-[#D6B472]/45 text-xs font-medium text-[#FAF5F0] inline-flex items-center justify-center gap-2 hover:bg-[#251F28] transition-colors cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4 text-[#D6B472]" />
                  {handPhoto ? 'Upload a different photo' : 'Upload hand photo from gallery'}
                </button>
              </>
            ) : (
              <div className="pt-0.5">
                <button
                  type="button"
                  onClick={() => fileRef.current?.click()}
                  className="w-full min-h-[42px] px-4 rounded-2xl bg-[#151117] border border-white/10 text-[11px] font-medium text-[#C4B9C7] inline-flex items-center justify-center gap-2 hover:border-[#D6B472]/50 hover:text-[#FAF5F0] transition-colors cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-[#D6B472]" />
                  {handPhoto ? 'Replace uploaded photo' : 'Have a saved hand photo? Upload it'}
                </button>
              </div>
            )}

            {(handPhoto || cameraOpen) && (
              <button
                type="button"
                onClick={() => {
                  stopCamera();
                  setHandPhoto(null);
                  setPhotoFromGuide(false);
                  setShowFitControls(false);
                  setResultPhoto(null);
                  setShowOverlayMode(false);
                }}
                className="text-xs text-[#D6B472] hover:text-[#FAF5F0] cursor-pointer"
              >
                Switch back to predefined studio hand
              </button>
            )}
          </div>

          {/* Shape & Length */}
          <div className="grid grid-cols-2 gap-3">
            <div className="space-y-1.5">
              <label htmlFor="tryon-shape" className="text-xs font-semibold text-[#FAF5F0]">
                2. Nail shape
              </label>
              <select
                id="tryon-shape"
                value={settings.shape}
                onChange={(e) =>
                  onChangeSettings({ ...settings, shape: e.target.value as NailShape })
                }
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
              <label htmlFor="tryon-length" className="text-xs font-semibold text-[#FAF5F0]">
                3. Nail length
              </label>
              <select
                id="tryon-length"
                value={settings.length}
                onChange={(e) =>
                  onChangeSettings({ ...settings, length: e.target.value as NailLength })
                }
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

          {/* Active Design Summary */}
          <div className="rounded-2xl bg-[#151117] p-4 border border-white/10 space-y-2">
            <p className="text-xs font-semibold text-[#FAF5F0]">Selected design</p>
            <p className="text-xs text-[#C4B9C7]">
              {settings.length} {settings.shape} · {settings.finish} ·{' '}
              {settings.nailArt.join(', ') || 'Clean polish'}
            </p>
            <div className="flex items-center gap-2 pt-1">
              <span
                className="w-5 h-5 rounded-full border border-white/25"
                style={{ backgroundColor: settings.baseColor }}
              />
              <span
                className="w-5 h-5 rounded-full border border-white/25"
                style={{ backgroundColor: settings.tipColor }}
              />
              <span className="text-[11px] text-[#9A8E9D] truncate">{settings.prompt}</span>
            </div>
          </div>

          {/* Quick preset picker */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#FAF5F0]">Pick a saved or curated look</p>
            <div className="flex gap-2 overflow-x-auto pb-1">
              {[...savedDesigns.slice(0, 3), ...EXPLORE_INSPIRATION.slice(0, 5)].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onChangeSettings({
                      ...settings,
                      shape: item.shape,
                      length: item.length,
                      finish: item.finish,
                      baseColor: item.baseColor,
                      tipColor: item.tipColor,
                      nailArt: item.nailArt,
                      prompt: item.prompt,
                    });
                    setSelectedRefImage(item.imageUrl || null);
                  }}
                  className="shrink-0 px-3 py-2 rounded-full bg-[#251F28] border border-white/12 text-[11px] font-medium text-[#FAF5F0] hover:border-[#D6B472] cursor-pointer whitespace-nowrap"
                >
                  {item.title}
                </button>
              ))}
            </div>
          </div>

          {/* Guided Capture Fit Controls */}
          {handPhoto && photoFromGuide && !resultPhoto && (
            <div className="rounded-2xl bg-[#151117] p-4 border border-[#D6B472]/35 space-y-3 text-xs">
              <div className="flex items-center justify-between gap-2">
                <button
                  type="button"
                  onClick={() => setShowFitControls((v) => !v)}
                  className="inline-flex items-center gap-1.5 font-semibold text-[#FAF5F0] cursor-pointer"
                >
                  <SlidersHorizontal className="w-3.5 h-3.5 text-[#D6B472]" />
                  Fine-tune hand proportions
                </button>
                <button
                  type="button"
                  onClick={() => setGuideOffset({ x: 0, y: 0, scale: 1 })}
                  className="text-[11px] text-[#D6B472] hover:text-[#FAF5F0] cursor-pointer"
                >
                  Reset
                </button>
              </div>
              {showFitControls && (
                <div className="space-y-2.5 pt-1">
                  <label className="block space-y-1">
                    <span className="text-[#C4B9C7]">
                      Hand scale ({Math.round(guideOffset.scale * 100)}%)
                    </span>
                    <input
                      type="range"
                      min="0.7"
                      max="1.3"
                      step="0.01"
                      value={guideOffset.scale}
                      onChange={(e) =>
                        setGuideOffset((prev) => ({ ...prev, scale: Number(e.target.value) }))
                      }
                      className="w-full accent-[#D6B472]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#C4B9C7]">Horizontal shift ({guideOffset.x}%)</span>
                    <input
                      type="range"
                      min="-12"
                      max="12"
                      step="0.5"
                      value={guideOffset.x}
                      onChange={(e) =>
                        setGuideOffset((prev) => ({ ...prev, x: Number(e.target.value) }))
                      }
                      className="w-full accent-[#D6B472]"
                    />
                  </label>
                  <label className="block space-y-1">
                    <span className="text-[#C4B9C7]">Vertical shift ({guideOffset.y}%)</span>
                    <input
                      type="range"
                      min="-12"
                      max="12"
                      step="0.5"
                      value={guideOffset.y}
                      onChange={(e) =>
                        setGuideOffset((prev) => ({ ...prev, y: Number(e.target.value) }))
                      }
                      className="w-full accent-[#D6B472]"
                    />
                  </label>
                </div>
              )}
            </div>
          )}

          {/* Primary CTA */}
          <div className="space-y-2 pt-1">
            {handPhoto ? (
              <>
                <button
                  type="button"
                  onClick={handleDownloadActivePreview}
                  className="w-full min-h-[48px] px-5 rounded-full bg-[#D6B472] text-[#19141B] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#E1C386] transition-colors cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  {photoFromGuide ? 'Download Your Hand Preview' : 'Download Studio Hand Preview'}
                </button>

                <button
                  type="button"
                  onClick={handleRunAITryOn}
                  disabled={loading}
                  className="w-full min-h-[44px] px-5 rounded-full bg-[#251F28] border border-[#D6B472]/45 text-[#FAF5F0] text-xs font-semibold inline-flex items-center justify-center gap-2 hover:border-[#D6B472] disabled:opacity-50 transition-colors cursor-pointer"
                >
                  {loading ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <Sparkles className="w-4 h-4 text-[#D6B472]" />
                  )}
                  {loading ? 'Applying Design...' : 'Apply Design With AI'}
                </button>

                {!photoFromGuide && (
                  <button
                    type="button"
                    onClick={() => setShowOverlayMode((v) => !v)}
                    className="w-full min-h-[40px] px-4 rounded-full bg-[#151117] border border-white/12 text-[#C4B9C7] text-xs font-medium inline-flex items-center justify-center gap-1.5 hover:border-[#F7DCE5] hover:text-[#FAF5F0] transition-colors cursor-pointer"
                  >
                    <Move className="w-3.5 h-3.5" />
                    {showOverlayMode
                      ? 'Hide Manual Overlay Preview'
                      : 'Manual Overlay Preview (Non-AI)'}
                  </button>
                )}
              </>
            ) : (
              <button
                type="button"
                onClick={handleDownloadActivePreview}
                className="w-full min-h-[48px] px-5 rounded-full bg-[#D6B472] text-[#19141B] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#E1C386] transition-colors cursor-pointer"
              >
                <Download className="w-4 h-4" />
                Download {activeHand.label} Hand Preview
              </button>
            )}
          </div>

          {showOverlayMode && handPhoto && !photoFromGuide && (
            <div className="rounded-2xl bg-[#151117] p-4 border border-[#D6B472]/35 space-y-3 text-xs">
              <p className="font-semibold text-[#FAF5F0]">Manual overlay controls</p>
              <label className="block space-y-1">
                <span className="text-[#C4B9C7]">Scale ({Math.round(overlayScale * 100)}%)</span>
                <input
                  type="range"
                  min="0.4"
                  max="1.8"
                  step="0.05"
                  value={overlayScale}
                  onChange={(e) => setOverlayScale(Number(e.target.value))}
                  className="w-full accent-[#D6B472]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[#C4B9C7]">Rotation ({overlayRotate}°)</span>
                <input
                  type="range"
                  min="-60"
                  max="60"
                  step="1"
                  value={overlayRotate}
                  onChange={(e) => setOverlayRotate(Number(e.target.value))}
                  className="w-full accent-[#D6B472]"
                />
              </label>
              <label className="block space-y-1">
                <span className="text-[#C4B9C7]">
                  Opacity ({Math.round(overlayOpacity * 100)}%)
                </span>
                <input
                  type="range"
                  min="0.3"
                  max="1"
                  step="0.05"
                  value={overlayOpacity}
                  onChange={(e) => setOverlayOpacity(Number(e.target.value))}
                  className="w-full accent-[#D6B472]"
                />
              </label>
              <button
                type="button"
                onClick={handleDownloadOverlayComposite}
                className="w-full min-h-[40px] rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                Download Overlay Preview
              </button>
            </div>
          )}
        </div>

        {/* Preview Stage Column */}
        <div className="lg:col-span-7 bg-[#1C171E] rounded-[28px] p-6 border border-white/10 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="font-display text-2xl font-semibold text-[#FAF5F0]">
              {cameraOpen
                ? 'Align Your Hand With the Guide'
                : resultPhoto
                ? 'Before & After Comparison'
                : handPhoto
                ? photoFromGuide
                  ? 'Your Guided Hand Preview'
                  : 'Your Hand Try-On'
                : `${activeHand.label} Skin Tone Preview`}
            </h2>
            {!cameraOpen && (
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.max(1, Number((z - 0.25).toFixed(2))))}
                  aria-label="Zoom out"
                  className="min-w-[38px] min-h-[38px] rounded-full border border-white/15 flex items-center justify-center text-[#FAF5F0] cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <span className="text-xs text-[#C4B9C7] w-12 text-center tabular-nums">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  type="button"
                  onClick={() => setZoom((z) => Math.min(2.5, Number((z + 0.25).toFixed(2))))}
                  aria-label="Zoom in"
                  className="min-w-[38px] min-h-[38px] rounded-full border border-white/15 flex items-center justify-center text-[#FAF5F0] cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
                {resultPhoto && (
                  <button
                    type="button"
                    onClick={() => downloadDataUrl(resultPhoto, 'nailboss-virtual-tryon.png')}
                    className="min-h-[38px] px-4 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Download
                  </button>
                )}
              </div>
            )}
          </div>

          {error && (
            <div className="rounded-2xl bg-[#2B2028] border border-[#E8B9C9]/35 p-4 flex items-start gap-3">
              <AlertCircle className="w-5 h-5 text-[#F29CB4] shrink-0 mt-0.5" />
              <div className="space-y-1 text-xs">
                <p className="font-semibold text-[#FAF5F0]">
                  {error.requiresPaidKey
                    ? 'AI image editing requires a billing-enabled API key'
                    : 'Try-on notice'}
                </p>
                <p className="text-[#C4B9C7] leading-relaxed">{error.message}</p>
                {handPhoto && !photoFromGuide && !showOverlayMode && (
                  <button
                    type="button"
                    onClick={() => setShowOverlayMode(true)}
                    className="mt-1 inline-flex items-center gap-1 text-[#D6B472] font-semibold hover:text-[#FAF5F0] cursor-pointer"
                  >
                    Open Manual Overlay Preview instead →
                  </button>
                )}
              </div>
            </div>
          )}

          {/* Stage */}
          <div className="rounded-3xl bg-[#151117] border border-white/10 overflow-hidden flex items-center justify-center relative">
            {cameraOpen ? (
              <div className="relative w-full aspect-[1200/896] bg-black overflow-hidden">
                <video
                  ref={videoRef}
                  playsInline
                  muted
                  autoPlay
                  className={`w-full h-full object-cover block ${
                    facingMode === 'user' ? '-scale-x-100' : ''
                  }`}
                />

                {/* User's hand outline guide overlay — white background turns transparent via invert + screen blend */}
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <img
                    src={HAND_GUIDE_IMAGE_URL}
                    alt="Hand placement outline guide"
                    className={`h-[96%] aspect-square object-contain opacity-90 select-none mix-blend-screen [filter:invert(1)_sepia(0.28)_saturate(1.25)_brightness(1.2)] transition-transform duration-200 ${
                      guideFlippedLeft ? '-scale-x-100' : ''
                    }`}
                  />
                </div>

                {cameraStarting && (
                  <div className="absolute inset-0 bg-black/55 flex items-center justify-center gap-2 text-xs text-[#FAF5F0]">
                    <Loader2 className="w-5 h-5 animate-spin text-[#D6B472]" />
                    <span>Starting camera…</span>
                  </div>
                )}

                {/* Top guidance label */}
                <div className="absolute top-3 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
                  <span className="px-3 py-1 rounded-full bg-[#120F14]/75 backdrop-blur-sm text-[11px] font-medium text-[#FAF5F0] border border-white/15">
                    {guideFlippedLeft ? 'Left hand outline' : 'Right hand outline'}
                  </span>
                  <button
                    type="button"
                    onClick={stopCamera}
                    aria-label="Close camera"
                    className="pointer-events-auto w-9 h-9 rounded-full bg-[#120F14]/80 border border-white/20 text-[#FAF5F0] flex items-center justify-center cursor-pointer"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Bottom camera controls */}
                <div className="absolute bottom-4 inset-x-0 flex items-center justify-center gap-6">
                  <button
                    type="button"
                    onClick={() => setGuideFlippedLeft((v) => !v)}
                    aria-label="Flip hand outline left or right"
                    className="min-h-[42px] px-3.5 rounded-full bg-[#120F14]/80 backdrop-blur-sm border border-white/20 text-[#FAF5F0] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <FlipHorizontal2 className="w-4 h-4 text-[#D6B472]" />
                    {guideFlippedLeft ? 'L' : 'R'} Hand
                  </button>

                  <button
                    type="button"
                    onClick={handleCapturePhoto}
                    disabled={cameraStarting}
                    aria-label="Take hand picture"
                    className="w-16 h-16 rounded-full bg-[#D6B472] border-4 border-[#FAF5F0] shadow-[0_6px_24px_rgba(0,0,0,0.5)] flex items-center justify-center hover:scale-105 active:scale-95 disabled:opacity-50 transition-transform cursor-pointer"
                  >
                    <Camera className="w-6 h-6 text-[#19141B]" />
                  </button>

                  <button
                    type="button"
                    onClick={handleToggleFacingMode}
                    aria-label="Switch front or rear camera"
                    className="min-h-[42px] px-3.5 rounded-full bg-[#120F14]/80 backdrop-blur-sm border border-white/20 text-[#FAF5F0] text-[11px] font-medium inline-flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5 text-[#D6B472]" />
                    Flip
                  </button>
                </div>
              </div>
            ) : !handPhoto ? (
              <div className="w-full space-y-3">
                {onToggleHeroHand && (
                  <div className="flex justify-center">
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
                  </div>
                )}
                <div
                  className="w-full transition-transform duration-150 origin-center"
                  style={{ transform: `scale(${zoom})` }}
                >
                  {useHeroHand ? (
                    <div className="max-w-[420px] mx-auto w-full">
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
                </div>
              </div>
            ) : photoFromGuide && !resultPhoto && adjustedGuideAnchors ? (
              <div
                className="w-full transition-transform duration-150 origin-center"
                style={{ transform: `scale(${zoom})` }}
              >
                <RealHandPreview
                  fingers={fingers}
                  handTone={handTone}
                  customImageUrl={handPhoto}
                  customAlt="Captured hand preview with proportional nails"
                  customAnchors={adjustedGuideAnchors}
                />
              </div>
            ) : (
              <div
                ref={stageRef}
                className="relative w-full overflow-hidden select-none touch-none"
                style={{ maxHeight: 540 }}
                onPointerMove={handlePointerMove}
                onPointerUp={() => setDragging(false)}
                onPointerLeave={() => setDragging(false)}
              >
                <div
                  className="relative w-full flex items-center justify-center transition-transform duration-150 origin-center"
                  style={{ transform: `scale(${zoom})` }}
                >
                  <img
                    src={handPhoto}
                    alt="Original uploaded hand"
                    className="w-full max-h-[540px] object-contain block"
                  />

                  {resultPhoto && (
                    <div
                      className="absolute inset-0 overflow-hidden"
                      style={{ clipPath: `inset(0 ${100 - comparePct}% 0 0)` }}
                    >
                      <img
                        src={resultPhoto}
                        alt="AI virtual nail try-on result"
                        className="w-full h-full object-contain block"
                      />
                    </div>
                  )}

                  {resultPhoto && (
                    <div
                      className="absolute inset-y-0 w-0.5 bg-[#D6B472] shadow-[0_0_8px_rgba(0,0,0,0.6)] pointer-events-none"
                      style={{ left: `${comparePct}%` }}
                    />
                  )}

                  {showOverlayMode && (
                    <div
                      onPointerDown={(e) => {
                        e.currentTarget.setPointerCapture(e.pointerId);
                        setDragging(true);
                      }}
                      className="absolute cursor-grab active:cursor-grabbing"
                      style={{
                        left: `${overlayPos.x}%`,
                        top: `${overlayPos.y}%`,
                        opacity: overlayOpacity,
                        transform: `translate(-50%, -50%) scale(${overlayScale}) rotate(${overlayRotate}deg)`,
                      }}
                      title="Drag to position nails over your hand"
                    >
                      <HandSetPreview compact fingers={fingers} />
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          {resultPhoto && (
            <div className="space-y-1.5 pt-1">
              <div className="flex items-center justify-between text-xs text-[#C4B9C7]">
                <span>After (AI Try-On)</span>
                <span>Before (Original Hand)</span>
              </div>
              <input
                type="range"
                min="0"
                max="100"
                value={comparePct}
                onChange={(e) => setComparePct(Number(e.target.value))}
                aria-label="Before and after comparison slider"
                className="w-full accent-[#D6B472]"
              />
            </div>
          )}

          <p className="text-xs text-[#9A8E9D] leading-relaxed">
            Privacy & preservation note: Captured and uploaded photographs stay on your device
            unless you tap Apply Design With AI, in which case they are sent only for processing
            and are never stored on our servers.
          </p>
        </div>
      </div>
    </div>
  );
};
