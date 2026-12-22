import React, { useMemo, useState } from 'react';
import { Camera, Heart, Search, Sparkles, X } from 'lucide-react';
import type { ExploreCategory, HandToneId, InspirationItem } from '../types/nail.ts';
import {
  createUniformFingers,
  EXPLORE_CATEGORIES,
  EXPLORE_INSPIRATION,
  NAIL_SHAPES,
} from '../data/catalog.ts';
import { EditorialImage } from './EditorialImage.tsx';
import { HandToneSelector, RealHandPreview } from './RealHandPreview.tsx';

interface ExploreViewProps {
  favouriteIds: string[];
  handTone: HandToneId;
  onChangeHandTone: (tone: HandToneId) => void;
  onToggleFavourite: (id: string) => void;
  onGenerateSimilar: (item: InspirationItem) => void;
  onTryDesign: (item: InspirationItem) => void;
}

export const ExploreView: React.FC<ExploreViewProps> = ({
  favouriteIds,
  handTone,
  onChangeHandTone,
  onToggleFavourite,
  onGenerateSimilar,
  onTryDesign,
}) => {
  const [category, setCategory] = useState<ExploreCategory>('All');
  const [shapeFilter, setShapeFilter] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');
  const [activeItem, setActiveItem] = useState<InspirationItem | null>(null);

  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return EXPLORE_INSPIRATION.filter((item) => {
      const catMatch =
        category === 'All' ||
        item.category === category ||
        item.secondaryCategories.includes(category);
      const shapeMatch = shapeFilter === 'All' || item.shape === shapeFilter;
      const textMatch =
        !q ||
        item.title.toLowerCase().includes(q) ||
        item.subtitle.toLowerCase().includes(q) ||
        item.prompt.toLowerCase().includes(q) ||
        item.nailArt.some((a) => a.toLowerCase().includes(q)) ||
        item.finish.toLowerCase().includes(q);
      return catMatch && shapeMatch && textMatch;
    });
  }, [category, shapeFilter, searchQuery]);

  return (
    <div className="space-y-8 pb-12">
      <header className="space-y-3">
        <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D6B472]">
          Curated Gallery
        </p>
        <h1 className="text-3xl sm:text-4xl font-semibold text-[#FAF5F0]">
          Explore nail designs
        </h1>
        <p className="text-sm text-[#C4B9C7] max-w-2xl">
          Switch hand tones below to preview custom studio sets across Deep, Bronze, Olive, Light,
          and Fair skin tones.
        </p>
        <div className="pt-1">
          <HandToneSelector selectedTone={handTone} onSelectTone={onChangeHandTone} />
        </div>
      </header>

      {/* Search & Shape Filter */}
      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9A8E9D] absolute left-4 top-1/2 -translate-y-1/2" />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search French tips, chrome, bridal, floral, cat eye..."
            className="w-full min-h-[46px] pl-11 pr-4 rounded-full bg-[#1C171E] border border-white/12 text-sm text-[#FAF5F0] placeholder:text-[#9A8E9D] focus:border-[#D6B472] focus:outline-none"
          />
        </div>
        <select
          aria-label="Filter by nail shape"
          value={shapeFilter}
          onChange={(e) => setShapeFilter(e.target.value)}
          className="min-h-[46px] px-4 rounded-full bg-[#1C171E] border border-white/12 text-sm text-[#FAF5F0] focus:border-[#D6B472] focus:outline-none cursor-pointer"
        >
          <option value="All">All shapes</option>
          {NAIL_SHAPES.map((s) => (
            <option key={s} value={s}>
              {s}
            </option>
          ))}
        </select>
      </div>

      {/* Category tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 -mx-1 px-1">
        {EXPLORE_CATEGORIES.map((cat) => {
          const active = category === cat;
          return (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#D6B472] text-[#19141B] font-semibold'
                  : 'bg-[#1C171E] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50 hover:text-[#FAF5F0]'
              }`}
            >
              {cat}
            </button>
          );
        })}
      </div>

      {/* Pinterest-inspired masonry grid */}
      {filtered.length === 0 ? (
        <div className="bg-[#1C171E] rounded-3xl p-12 text-center border border-white/10 space-y-3">
          <p className="font-display text-2xl font-semibold text-[#FAF5F0]">
            No matching looks found
          </p>
          <p className="text-sm text-[#9A8E9D]">
            Try clearing your search or choosing another nail category.
          </p>
          <button
            type="button"
            onClick={() => {
              setCategory('All');
              setShapeFilter('All');
              setSearchQuery('');
            }}
            className="min-h-[44px] px-5 py-2 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold cursor-pointer"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 space-y-6">
          {filtered.map((item, idx) => {
            const isFav = favouriteIds.includes(item.id);
            const tall = idx % 2 === 0;
            return (
              <article
                key={item.id}
                className="break-inside-avoid bg-[#1C171E] rounded-3xl overflow-hidden border border-white/10 hover:border-[#D6B472]/50 transition-all"
              >
                <div
                  className={`relative overflow-hidden bg-[#151117] ${
                    item.imageUrl ? (tall ? 'aspect-[3/4]' : 'aspect-[4/4]') : ''
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveItem(item)}
                    className="w-full h-full block text-left cursor-pointer"
                    aria-label={`View details for ${item.title}`}
                  >
                    {item.imageUrl ? (
                      <EditorialImage
                        src={item.imageUrl}
                        alt={item.title}
                        fallbackTitle={item.title}
                        className="w-full h-full object-cover hover:scale-[1.03] transition-transform duration-300"
                      />
                    ) : (
                      <RealHandPreview
                        compact
                        handTone={handTone}
                        fingers={
                          item.fingers ||
                          createUniformFingers({
                            baseColor: item.baseColor,
                            tipColor: item.tipColor,
                            shape: item.shape,
                            length: item.length,
                            finish: item.finish,
                            hasFrenchTip: item.nailArt.includes('French Tips'),
                            artStyle: item.nailArt[0] || 'None',
                          })
                        }
                      />
                    )}
                  </button>
                  <button
                    type="button"
                    onClick={() => onToggleFavourite(item.id)}
                    aria-label={isFav ? `Unfavourite ${item.title}` : `Favourite ${item.title}`}
                    className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-full bg-[#120F14]/82 backdrop-blur-sm border border-white/15 flex items-center justify-center hover:bg-[#120F14] cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isFav ? 'fill-[#F29CB4] text-[#F29CB4]' : 'text-[#FAF5F0]'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-5 space-y-3">
                  <div>
                    <p className="text-xs text-[#D6B472] font-medium">
                      {item.category} · {item.shape} · {item.finish}
                    </p>
                    <h2 className="font-display text-2xl font-semibold text-[#FAF5F0] mt-0.5">
                      {item.title}
                    </h2>
                    <p className="text-xs text-[#9A8E9D] mt-1">{item.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <button
                      type="button"
                      onClick={() => onGenerateSimilar(item)}
                      className="flex-1 min-h-[42px] px-3.5 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold hover:bg-[#E1C386] transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Sparkles className="w-3.5 h-3.5" />
                      Generate similar
                    </button>
                    <button
                      type="button"
                      onClick={() => onTryDesign(item)}
                      className="min-h-[42px] px-3.5 rounded-full bg-[#251F28] text-[#FAF5F0] border border-white/12 text-xs font-medium hover:border-[#F7DCE5]/60 transition-colors inline-flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Try this
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Detail Modal */}
      {activeItem && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-4"
          onClick={() => setActiveItem(null)}
        >
          <div
            className="bg-[#1C171E] border border-white/15 rounded-[28px] max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="relative bg-[#151117]">
              {activeItem.imageUrl ? (
                <EditorialImage
                  src={activeItem.imageUrl}
                  alt={activeItem.title}
                  className="w-full max-h-[400px] object-cover"
                />
              ) : (
                <RealHandPreview
                  compact
                  handTone={handTone}
                  fingers={
                    activeItem.fingers ||
                    createUniformFingers({
                      baseColor: activeItem.baseColor,
                      tipColor: activeItem.tipColor,
                      shape: activeItem.shape,
                      length: activeItem.length,
                      finish: activeItem.finish,
                      hasFrenchTip: activeItem.nailArt.includes('French Tips'),
                      artStyle: activeItem.nailArt[0] || 'None',
                    })
                  }
                />
              )}
              <button
                type="button"
                onClick={() => setActiveItem(null)}
                aria-label="Close design details"
                className="absolute top-4 right-4 min-w-[44px] min-h-[44px] rounded-full bg-[#120F14]/90 border border-white/20 flex items-center justify-center text-[#FAF5F0] shadow-md cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="p-6 sm:p-8 space-y-5">
              <div>
                <p className="text-xs font-medium text-[#D6B472]">
                  {activeItem.category} · {activeItem.shape} · {activeItem.length} · {activeItem.finish}
                </p>
                <h2 className="font-display text-3xl font-semibold text-[#FAF5F0] mt-1">
                  {activeItem.title}
                </h2>
                <p className="text-sm text-[#C4B9C7] leading-relaxed mt-2">
                  {activeItem.prompt}
                </p>
              </div>

              {!activeItem.imageUrl && (
                <HandToneSelector selectedTone={handTone} onSelectTone={onChangeHandTone} compact />
              )}

              <div className="flex items-center gap-4 text-xs text-[#C4B9C7]">
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-5 h-5 rounded-full border border-white/25"
                    style={{ backgroundColor: activeItem.baseColor }}
                  />
                  Base {activeItem.baseColor}
                </span>
                <span className="inline-flex items-center gap-2">
                  <span
                    className="w-5 h-5 rounded-full border border-white/25"
                    style={{ backgroundColor: activeItem.tipColor }}
                  />
                  Accent {activeItem.tipColor}
                </span>
              </div>

              <div className="flex flex-wrap gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    onGenerateSimilar(activeItem);
                    setActiveItem(null);
                  }}
                  className="flex-1 min-h-[46px] px-5 rounded-full bg-[#D6B472] text-[#19141B] text-sm font-semibold hover:bg-[#E1C386] transition-colors cursor-pointer"
                >
                  Generate Similar Design
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onTryDesign(activeItem);
                    setActiveItem(null);
                  }}
                  className="flex-1 min-h-[46px] px-5 rounded-full bg-[#251F28] text-[#FAF5F0] border border-white/15 text-sm font-medium hover:border-[#F7DCE5]/60 transition-colors cursor-pointer"
                >
                  Try This Design
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
