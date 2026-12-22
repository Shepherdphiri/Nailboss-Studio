import React from 'react';
import { ArrowRight, Camera, Heart, Sparkles } from 'lucide-react';
import type { HandToneId, InspirationItem, NavSection, SavedDesign } from '../types/nail.ts';
import { createUniformFingers, EXPLORE_INSPIRATION } from '../data/catalog.ts';
import { EditorialImage } from './EditorialImage.tsx';
import { HeroHandCustomiser } from './HeroHandCustomiser.tsx';
import { HandToneSelector, RealHandPreview } from './RealHandPreview.tsx';

interface HomeViewProps {
  onNavigate: (section: NavSection) => void;
  recentDesigns: SavedDesign[];
  favouriteIds: string[];
  handTone: HandToneId;
  onChangeHandTone: (tone: HandToneId) => void;
  onToggleFavourite: (id: string) => void;
  onUseInspiration: (item: InspirationItem) => void;
  onCustomiseHeroLook: () => void;
  onTryInspiration: (item: InspirationItem) => void;
  onOpenSavedDesign: (design: SavedDesign) => void;
}

export const HomeView: React.FC<HomeViewProps> = ({
  onNavigate,
  recentDesigns,
  favouriteIds,
  handTone,
  onChangeHandTone,
  onToggleFavourite,
  onUseInspiration,
  onCustomiseHeroLook,
  onTryInspiration,
  onOpenSavedDesign,
}) => {
  const heroItem = EXPLORE_INSPIRATION[0];
  const heroFingers = React.useMemo(() => {
    const base = createUniformFingers({
      baseColor: heroItem.baseColor,
      tipColor: heroItem.tipColor,
      shape: heroItem.shape,
      length: heroItem.length,
      finish: heroItem.finish,
      hasFrenchTip: true,
      hasGlitter: false,
      hasRhinestones: false,
      artStyle: 'French Tips',
    });
    return {
      ...base,
      ring: {
        ...base.ring,
        hasRhinestones: true,
        artStyle: 'Rhinestones' as const,
      },
    };
  }, [heroItem]);
  const trending = EXPLORE_INSPIRATION.filter((item) => item.isTrending).slice(0, 6);
  const popularStyles = [
    { name: 'French Tips', count: 'Micro & chrome edges', filter: 'French Tips' as const },
    { name: 'Bridal Glaze', count: 'Milky blush & pearls', filter: 'Bridal' as const },
    { name: 'Velvet Cat Eye', count: 'Magnetic silk sheen', filter: 'Seasonal' as const },
    { name: 'Sculpted 3D', count: 'Water-ripple gel art', filter: '3D Nail Art' as const },
  ];

  const favouriteItems = EXPLORE_INSPIRATION.filter((item) => favouriteIds.includes(item.id));
  const favouriteSaved = recentDesigns.filter((d) => d.isFavourite);

  return (
    <div className="space-y-14 pb-12">
      {/* Hero Banner */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
        <div className="lg:col-span-6 flex flex-col justify-center space-y-6 py-4">
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D6B472]">
            NailBoss AI Design Studio
          </p>
          <h1 className="text-4xl sm:text-5xl lg:text-[3.5rem] font-semibold leading-[1.06] tracking-[-0.02em] text-[#FAF5F0]">
            Bespoke manicure design, imagined on every skin tone.
          </h1>
          <p className="text-base leading-relaxed text-[#C4B9C7] max-w-xl">
            Describe a dream manicure, preview it on real hands across diverse skin tones,
            customise every individual nail, and analyse inspiration photos effortlessly.
          </p>
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => onNavigate('create')}
              className="min-h-[48px] px-7 py-3 rounded-full bg-[#D6B472] text-[#19141B] text-sm font-semibold inline-flex items-center gap-2 hover:bg-[#E1C386] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Sparkles className="w-4 h-4" strokeWidth={1.9} />
              Create New Design
            </button>
            <button
              type="button"
              onClick={() => onNavigate('tryon')}
              className="min-h-[48px] px-7 py-3 rounded-full bg-[#251F28] text-[#FAF5F0] border border-white/15 text-sm font-medium inline-flex items-center gap-2 hover:border-[#D6B472]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#F7DCE5]" strokeWidth={1.75} />
              Virtual Try-On
            </button>
          </div>
          <div className="pt-2">
            <HandToneSelector selectedTone={handTone} onSelectTone={onChangeHandTone} />
          </div>
        </div>

        <div className="lg:col-span-6 relative rounded-[28px] overflow-hidden min-h-[340px] sm:min-h-[440px] aspect-[896/1200] sm:aspect-auto shadow-[0_24px_60px_rgba(0,0,0,0.45)] bg-[#1C171E] border border-white/10">
          <HeroHandCustomiser
            fingers={heroFingers}
            handTone={handTone}
            showHighlights={false}
            className="w-full h-full lg:absolute lg:inset-0"
          />
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-[#120F14]/92 via-[#120F14]/45 to-transparent p-6 sm:p-8 flex items-end justify-between gap-4">
            <div className="text-[#FAF5F0]">
              <p className="text-xs text-[#D6B472]">Featured Look</p>
              <p className="font-display text-2xl font-semibold leading-tight mt-0.5">
                Velvet Rose Chrome French
              </p>
              <p className="text-xs text-[#C4B9C7] mt-1">Almond · Long · Chrome</p>
            </div>
            <button
              type="button"
              onClick={onCustomiseHeroLook}
              className="min-h-[44px] px-5 py-2 rounded-full bg-[#F7DCE5] text-[#19141B] text-xs font-semibold hover:bg-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              Customise Look
            </button>
          </div>
        </div>
      </section>

      {/* Popular Nail Styles */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#FAF5F0]">
              Popular nail styles
            </h2>
            <p className="text-sm text-[#9A8E9D] mt-1">
              Start from a timeless silhouette or jump straight into the studio.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[#D6B472] hover:text-[#FAF5F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            Explore all
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {popularStyles.map((style) => {
            const match = EXPLORE_INSPIRATION.find(
              (i) => i.category === style.filter || i.secondaryCategories.includes(style.filter)
            );
            return (
              <button
                key={style.name}
                type="button"
                onClick={() => (match ? onUseInspiration(match) : onNavigate('explore'))}
                className="group text-left bg-[#1C171E] rounded-3xl p-5 border border-white/10 hover:border-[#D6B472]/60 hover:bg-[#251F28] transition-all cursor-pointer"
              >
                <div className="flex items-center gap-2 mb-3">
                  <span
                    className="w-5 h-5 rounded-full border border-white/25"
                    style={{ backgroundColor: match?.baseColor || '#F7DCE5' }}
                    aria-hidden="true"
                  />
                  <span
                    className="w-5 h-5 rounded-full border border-white/25"
                    style={{ backgroundColor: match?.tipColor || '#D6B472' }}
                    aria-hidden="true"
                  />
                </div>
                <p className="font-display text-xl font-semibold text-[#FAF5F0] group-hover:text-[#D6B472] transition-colors">
                  {style.name}
                </p>
                <p className="text-xs text-[#9A8E9D] mt-1">{style.count}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* Trending Nail Inspiration */}
      <section className="space-y-5">
        <div className="flex items-end justify-between gap-4">
          <div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-[#FAF5F0]">
              Trending inspiration
            </h2>
            <p className="text-sm text-[#9A8E9D] mt-1">
              Diverse editorial manicures that pop vividly against obsidian studio light.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('explore')}
            className="min-h-[44px] inline-flex items-center gap-1.5 text-sm font-medium text-[#D6B472] hover:text-[#FAF5F0] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            View gallery
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
          {trending.map((item) => {
            const isFav = favouriteIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="group bg-[#1C171E] rounded-3xl overflow-hidden border border-white/10 hover:border-[#D6B472]/50 transition-all flex flex-col"
              >
                <div className="relative aspect-[4/3] overflow-hidden bg-[#151117]">
                  {item.imageUrl ? (
                    <EditorialImage
                      src={item.imageUrl}
                      alt={item.title}
                      fallbackTitle={item.title}
                      className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-300"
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
                  <button
                    type="button"
                    onClick={() => onToggleFavourite(item.id)}
                    aria-label={
                      isFav
                        ? `Remove ${item.title} from favourites`
                        : `Save ${item.title} to favourites`
                    }
                    className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-full bg-[#120F14]/80 backdrop-blur-sm border border-white/15 flex items-center justify-center hover:bg-[#120F14] transition-colors cursor-pointer"
                  >
                    <Heart
                      className={`w-4 h-4 ${
                        isFav ? 'fill-[#F29CB4] text-[#F29CB4]' : 'text-[#FAF5F0]'
                      }`}
                    />
                  </button>
                </div>

                <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#D6B472] font-medium">
                      {item.shape} · {item.length} · {item.finish}
                    </p>
                    <h3 className="font-display text-2xl font-semibold text-[#FAF5F0] mt-1">
                      {item.title}
                    </h3>
                    <p className="text-xs text-[#9A8E9D] mt-1">{item.subtitle}</p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => onUseInspiration(item)}
                      className="flex-1 min-h-[44px] px-4 py-2 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold hover:bg-[#E1C386] transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Open in Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => onTryInspiration(item)}
                      className="min-h-[44px] px-4 py-2 rounded-full bg-[#251F28] text-[#FAF5F0] border border-white/12 text-xs font-medium hover:border-[#F7DCE5]/60 transition-colors whitespace-nowrap cursor-pointer"
                    >
                      Try On
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      {/* Recently Created & Favourite Designs */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        <div className="bg-[#1C171E] rounded-3xl p-6 border border-white/10 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold text-[#FAF5F0]">Recently created</h2>
            <button
              type="button"
              onClick={() => onNavigate('designs')}
              className="min-h-[40px] text-xs font-medium text-[#D6B472] hover:text-[#FAF5F0] transition-colors whitespace-nowrap cursor-pointer"
            >
              My Designs
            </button>
          </div>
          {recentDesigns.length === 0 ? (
            <div className="py-8 text-center space-y-3 bg-[#151117] rounded-2xl border border-dashed border-[#D6B472]/35">
              <p className="text-sm text-[#C4B9C7]">
                Your custom creations will appear here as soon as you save a design.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('create')}
                className="min-h-[44px] px-5 py-2 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold hover:bg-[#E1C386] transition-colors cursor-pointer"
              >
                Create Your First Design
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {recentDesigns.slice(0, 4).map((design) => (
                <button
                  key={design.id}
                  type="button"
                  onClick={() => onOpenSavedDesign(design)}
                  className="text-left rounded-2xl overflow-hidden bg-[#151117] border border-white/10 hover:border-[#D6B472]/60 transition-colors cursor-pointer"
                >
                  <div className="aspect-[4/3] overflow-hidden bg-[#151117]">
                    {design.imageUrl ? (
                      <EditorialImage
                        src={design.imageUrl}
                        alt={design.title}
                        fallbackTitle={design.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <RealHandPreview compact handTone={handTone} fingers={design.fingers} />
                    )}
                  </div>
                  <div className="p-3">
                    <p className="font-medium text-sm text-[#FAF5F0] truncate">{design.title}</p>
                    <p className="text-xs text-[#9A8E9D] mt-0.5">
                      {design.shape} · {design.finish}
                    </p>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="bg-[#1C171E] rounded-3xl p-6 border border-white/10 space-y-5">
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-2xl font-semibold text-[#FAF5F0]">Favourite designs</h2>
            <span className="text-xs text-[#9A8E9D] tabular-nums">
              {favouriteItems.length + favouriteSaved.length} saved
            </span>
          </div>
          {favouriteItems.length === 0 && favouriteSaved.length === 0 ? (
            <div className="py-8 text-center space-y-3 bg-[#151117] rounded-2xl border border-dashed border-[#D6B472]/35">
              <p className="text-sm text-[#C4B9C7]">
                Tap the heart on any nail look in Explore to keep it close.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('explore')}
                className="min-h-[44px] px-5 py-2 rounded-full bg-[#251F28] text-[#FAF5F0] border border-white/15 text-xs font-medium hover:border-[#D6B472]/60 transition-colors cursor-pointer"
              >
                Browse Explore
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {favouriteItems.slice(0, 3).map((item) => (
                <div
                  key={item.id}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#151117] border border-white/8"
                >
                  <div className="w-16 h-16 rounded-xl overflow-hidden bg-[#251F28] shrink-0 flex items-center justify-center">
                    {item.imageUrl ? (
                      <EditorialImage
                        src={item.imageUrl}
                        alt={item.title}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span
                        className="w-8 h-8 rounded-full border border-white/25"
                        style={{ backgroundColor: item.baseColor }}
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm text-[#FAF5F0] truncate">{item.title}</p>
                    <p className="text-xs text-[#9A8E9D] truncate">
                      {item.shape} · {item.length} · {item.finish}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onUseInspiration(item)}
                    className="min-h-[40px] px-3.5 rounded-full bg-[#251F28] text-[#FAF5F0] text-xs font-medium border border-white/12 hover:border-[#D6B472]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Use
                  </button>
                </div>
              ))}
              {favouriteSaved.slice(0, 2).map((d) => (
                <div
                  key={d.id}
                  className="flex items-center gap-3 p-2.5 rounded-2xl bg-[#151117] border border-white/8"
                >
                  <div
                    className="w-16 h-16 rounded-xl shrink-0 border border-white/15"
                    style={{
                      background: `linear-gradient(135deg, ${d.baseColor}, ${d.tipColor})`,
                    }}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-medium text-sm text-[#FAF5F0] truncate">{d.title}</p>
                    <p className="text-xs text-[#9A8E9D] truncate">
                      {d.shape} · {d.finish}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onOpenSavedDesign(d)}
                    className="min-h-[40px] px-3.5 rounded-full bg-[#251F28] text-[#FAF5F0] text-xs font-medium border border-white/12 hover:border-[#D6B472]/60 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    Open
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>
    </div>
  );
};
