import React, { useEffect, useRef, useState } from 'react';
import type { FingerKey, FingerNailConfig, HandToneId } from '../types/nail.ts';
import {
  HERO_HAND_HEIGHT,
  HERO_HAND_IMAGE_URL,
  HERO_HAND_WIDTH,
  hitTestHeroNail,
  renderHeroHandToCanvas,
} from '../data/heroHand.ts';

interface HeroHandCustomiserProps {
  fingers: Record<FingerKey, FingerNailConfig>;
  handTone: HandToneId;
  selectedFinger?: FingerKey | null;
  onSelectFinger?: (finger: FingerKey) => void;
  showHighlights?: boolean;
  className?: string;
}

export const HeroHandCustomiser: React.FC<HeroHandCustomiserProps> = ({
  fingers,
  handTone,
  selectedFinger = null,
  onSelectFinger,
  showHighlights = true,
  className = '',
}) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const imgRef = useRef<HTMLImageElement | null>(null);
  const [imgLoaded, setImgLoaded] = useState(false);
  const [hoveredFinger, setHoveredFinger] = useState<FingerKey | null>(null);

  // Load the canonical hero image once
  useEffect(() => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      imgRef.current = img;
      setImgLoaded(true);
    };
    img.src = HERO_HAND_IMAGE_URL;
  }, []);

  // Re-render whenever tone, nail config, selection, or hover updates
  useEffect(() => {
    const canvas = canvasRef.current;
    const img = imgRef.current;
    if (!canvas || !img || !imgLoaded) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    renderHeroHandToCanvas(ctx, img, fingers, handTone, {
      selectedFinger: showHighlights ? selectedFinger : null,
      hoveredFinger: showHighlights ? hoveredFinger : null,
      showHighlights,
    });
  }, [fingers, handTone, selectedFinger, hoveredFinger, showHighlights, imgLoaded]);

  const getPointerNorm = (e: React.PointerEvent<HTMLCanvasElement>): [number, number] => {
    const rect = e.currentTarget.getBoundingClientRect();
    if (!rect.width || !rect.height) return [-1, -1];
    // Handle object-cover centering if container aspect slightly differs from 896:1200
    const imgAspect = HERO_HAND_WIDTH / HERO_HAND_HEIGHT;
    const rectAspect = rect.width / rect.height;
    let drawW = rect.width;
    let drawH = rect.height;
    let offsetX = 0;
    let offsetY = 0;
    if (rectAspect > imgAspect) {
      drawH = rect.width / imgAspect;
      offsetY = (rect.height - drawH) / 2;
    } else {
      drawW = rect.height * imgAspect;
      offsetX = (rect.width - drawW) / 2;
    }
    const nx = (e.clientX - rect.left - offsetX) / drawW;
    const ny = (e.clientY - rect.top - offsetY) / drawH;
    return [nx, ny];
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onSelectFinger) return;
    const [nx, ny] = getPointerNorm(e);
    const hit = hitTestHeroNail(nx, ny, fingers);
    setHoveredFinger(hit ? hit.finger : null);
  };

  const handleClick = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!onSelectFinger) return;
    const [nx, ny] = getPointerNorm(e);
    const hit = hitTestHeroNail(nx, ny, fingers);
    if (hit) {
      onSelectFinger(hit.finger);
    }
  };

  return (
    <div
      className={`relative overflow-hidden bg-[#151117] select-none ${className}`}
    >
      {/* Instant initial photo paint while canvas initializes */}
      <img
        src={HERO_HAND_IMAGE_URL}
        alt="Velvet Rose Chrome French manicure on stacked hands"
        className={`w-full h-full object-cover block pointer-events-none transition-opacity duration-200 ${
          imgLoaded ? 'opacity-0' : 'opacity-100'
        }`}
        draggable={false}
      />
      <canvas
        ref={canvasRef}
        width={HERO_HAND_WIDTH}
        height={HERO_HAND_HEIGHT}
        onPointerMove={handlePointerMove}
        onPointerLeave={() => setHoveredFinger(null)}
        onPointerDown={handleClick}
        aria-label="Interactive hero hand manicure preview"
        className={`absolute inset-0 w-full h-full object-cover block ${
          onSelectFinger ? (hoveredFinger ? 'cursor-pointer' : 'cursor-default') : 'pointer-events-none'
        } ${imgLoaded ? 'opacity-100' : 'opacity-0'} transition-opacity duration-200`}
      />
    </div>
  );
};
