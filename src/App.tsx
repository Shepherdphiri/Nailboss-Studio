import React, { useEffect, useState } from 'react';
import {
  Camera,
  Compass,
  FolderHeart,
  Home,
  Sparkles,
} from 'lucide-react';
import type {
  DesignCollection,
  FingerKey,
  FingerNailConfig,
  HandToneId,
  InspirationItem,
  NailDesignSettings,
  NavSection,
  SavedDesign,
} from './types/nail.ts';
import {
  createUniformFingers,
  DEFAULT_DESIGN_SETTINGS,
  EXPLORE_INSPIRATION,
} from './data/catalog.ts';
import {
  loadCollections,
  loadFavouriteInspirationIds,
  loadHandTone,
  loadSavedDesigns,
  saveCollections,
  saveDesigns,
  saveFavouriteInspirationIds,
  saveHandTone,
} from './utils/storage.ts';
import { HomeView } from './components/HomeView.tsx';
import { AICreateView, type CreateStudioTab } from './components/AICreateView.tsx';
import { VirtualTryOnView } from './components/VirtualTryOnView.tsx';
import { ExploreView } from './components/ExploreView.tsx';
import { MyDesignsView } from './components/MyDesignsView.tsx';

function makeDefaultFingers(settings: NailDesignSettings): Record<FingerKey, FingerNailConfig> {
  return createUniformFingers({
    shape: settings.shape,
    length: settings.length,
    finish: settings.finish,
    baseColor: settings.baseColor,
    tipColor: settings.tipColor,
    hasFrenchTip: settings.nailArt.includes('French Tips'),
    hasGlitter: settings.finish === 'Glitter',
    hasRhinestones: settings.nailArt.includes('Rhinestones'),
    artStyle:
      settings.nailArt.find((a) => a !== 'French Tips') ||
      (settings.nailArt.includes('French Tips') ? 'French Tips' : 'None'),
  });
}

function FINGERS_SYNC_FROM_SETTINGS(
  current: Record<FingerKey, FingerNailConfig>,
  prev: NailDesignSettings,
  next: NailDesignSettings
): Record<FingerKey, FingerNailConfig> {
  const onlyShapeChanged =
    prev.shape !== next.shape &&
    prev.length === next.length &&
    prev.finish === next.finish &&
    prev.baseColor === next.baseColor &&
    prev.tipColor === next.tipColor;
  const onlyLengthChanged =
    prev.length !== next.length &&
    prev.shape === next.shape &&
    prev.finish === next.finish &&
    prev.baseColor === next.baseColor &&
    prev.tipColor === next.tipColor;

  if (onlyShapeChanged || onlyLengthChanged) {
    const keys = Object.keys(current) as FingerKey[];
    return keys.reduce((acc, k) => {
      acc[k] = {
        ...current[k],
        ...(onlyShapeChanged ? { shape: next.shape } : {}),
        ...(onlyLengthChanged ? { length: next.length } : {}),
      };
      return acc;
    }, {} as Record<FingerKey, FingerNailConfig>);
  }
  return makeDefaultFingers(next);
}

const NAV_ITEMS: Array<{
  id: NavSection;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
}> = [
  { id: 'home', label: 'Home', shortLabel: 'Home', icon: Home },
  { id: 'create', label: 'AI Create', shortLabel: 'Create', icon: Sparkles },
  { id: 'tryon', label: 'Virtual Try-On', shortLabel: 'Try-On', icon: Camera },
  { id: 'explore', label: 'Explore', shortLabel: 'Explore', icon: Compass },
  { id: 'designs', label: 'My Designs', shortLabel: 'Library', icon: FolderHeart },
];

export default function App() {
  const [section, setSection] = useState<NavSection>('home');
  const [createTab, setCreateTab] = useState<CreateStudioTab>('generator');
  const [settings, setSettings] = useState<NailDesignSettings>(DEFAULT_DESIGN_SETTINGS);
  const [handTone, setHandTone] = useState<HandToneId>(() => loadHandTone());
  const [historyState, setHistoryState] = useState<{
    stack: Array<Record<FingerKey, FingerNailConfig>>;
    idx: number;
  }>(() => ({
    stack: [makeDefaultFingers(DEFAULT_DESIGN_SETTINGS)],
    idx: 0,
  }));
  const [tryOnRefImage, setTryOnRefImage] = useState<string | null>(null);
  const [useHeroHand, setUseHeroHand] = useState<boolean>(true);

  const [savedDesigns, setSavedDesigns] = useState<SavedDesign[]>(() => loadSavedDesigns());
  const [collections, setCollections] = useState<DesignCollection[]>(() => loadCollections());
  const [favouriteIds, setFavouriteIds] = useState<string[]>(() => loadFavouriteInspirationIds());

  useEffect(() => {
    saveDesigns(savedDesigns);
  }, [savedDesigns]);

  useEffect(() => {
    saveCollections(collections);
  }, [collections]);

  useEffect(() => {
    saveFavouriteInspirationIds(favouriteIds);
  }, [favouriteIds]);

  useEffect(() => {
    saveHandTone(handTone);
  }, [handTone]);

  const currentFingers = historyState.stack[historyState.idx];

  const pushFingers = (next: Record<FingerKey, FingerNailConfig>) => {
    setHistoryState((prev) => {
      const sliced = prev.stack.slice(0, prev.idx + 1);
      const stack = [...sliced.slice(-24), next];
      return { stack, idx: stack.length - 1 };
    });
  };

  const handleUndo = () => {
    setHistoryState((prev) => ({
      ...prev,
      idx: Math.max(0, prev.idx - 1),
    }));
  };

  const handleRedo = () => {
    setHistoryState((prev) => ({
      ...prev,
      idx: Math.min(prev.stack.length - 1, prev.idx + 1),
    }));
  };

  const handleResetFingers = () => {
    pushFingers(makeDefaultFingers(DEFAULT_DESIGN_SETTINGS));
    setSettings(DEFAULT_DESIGN_SETTINGS);
  };

  const handleToggleFavouriteInspiration = (id: string) => {
    setFavouriteIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [id, ...prev]
    );
  };

  const loadInspirationIntoStudio = (
    item: InspirationItem,
    target: NavSection,
    tab?: CreateStudioTab
  ) => {
    const nextSettings: NailDesignSettings = {
      shape: item.shape,
      length: item.length,
      finish: item.finish,
      baseColor: item.baseColor,
      tipColor: item.tipColor,
      nailArt: item.nailArt,
      prompt: item.prompt,
    };
    setSettings(nextSettings);
    pushFingers(item.fingers ? item.fingers : makeDefaultFingers(nextSettings));
    setTryOnRefImage(item.imageUrl || null);
    // Keep the user's currently chosen hand pose & skin tone consistent across views
    if (tab) setCreateTab(tab);
    setSection(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCustomiseHeroLook = () => {
    const heroItem = EXPLORE_INSPIRATION[0];
    const base = createUniformFingers({
      shape: heroItem.shape,
      length: heroItem.length,
      finish: heroItem.finish,
      baseColor: heroItem.baseColor,
      tipColor: heroItem.tipColor,
      hasFrenchTip: true,
      hasGlitter: false,
      hasRhinestones: false,
      artStyle: 'French Tips',
    });
    const heroFingers = {
      ...base,
      ring: {
        ...base.ring,
        hasRhinestones: true,
        artStyle: 'Rhinestones' as const,
      },
    };
    setSettings({
      shape: heroItem.shape,
      length: heroItem.length,
      finish: heroItem.finish,
      baseColor: heroItem.baseColor,
      tipColor: heroItem.tipColor,
      nailArt: heroItem.nailArt,
      prompt: heroItem.prompt,
    });
    pushFingers(heroFingers);
    setTryOnRefImage(heroItem.imageUrl || null);
    setUseHeroHand(true);
    setCreateTab('editor');
    setSection('create');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveDesign = (params: {
    title: string;
    imageUrl?: string;
    source: 'ai-generated' | 'studio-custom' | 'inspiration';
    promptOverride?: string;
  }) => {
    const newDesign: SavedDesign = {
      id: `design-${Date.now()}`,
      title: params.title,
      prompt: params.promptOverride ?? settings.prompt,
      shape: settings.shape,
      length: settings.length,
      finish: settings.finish,
      baseColor: settings.baseColor,
      tipColor: settings.tipColor,
      nailArt: settings.nailArt,
      fingers: currentFingers,
      imageUrl: params.imageUrl,
      collectionId: collections[0]?.id || 'col-favourites',
      createdAt: new Date().toISOString(),
      isFavourite: false,
      source: params.source,
    };
    setSavedDesigns((prev) => [newDesign, ...prev]);
  };

  const handleOpenSavedDesign = (design: SavedDesign, target: NavSection = 'create') => {
    setSettings({
      shape: design.shape,
      length: design.length,
      finish: design.finish,
      baseColor: design.baseColor,
      tipColor: design.tipColor,
      nailArt: design.nailArt,
      prompt: design.prompt,
    });
    pushFingers(design.fingers);
    setTryOnRefImage(design.imageUrl || null);
    if (target === 'create') setCreateTab('editor');
    setSection(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleGenerateVariations = (design: SavedDesign) => {
    handleOpenSavedDesign(design, 'create');
    setCreateTab('generator');
  };

  const handleCreateCollection = (name: string) => {
    const col: DesignCollection = {
      id: `col-${Date.now()}`,
      name,
      createdAt: new Date().toISOString(),
    };
    setCollections((prev) => [...prev, col]);
  };

  const navigate = (next: NavSection) => {
    setSection(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen bg-[#120F14] text-[#FAF5F0] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:fixed lg:inset-y-0 lg:left-0 bg-[#171319] border-r border-white/10 px-6 py-8 justify-between z-30">
        <div className="space-y-10">
          <button
            type="button"
            onClick={() => navigate('home')}
            className="text-left focus:outline-none cursor-pointer"
          >
            <span className="font-display text-3xl font-semibold tracking-tight text-[#FAF5F0] block leading-none">
              NailBoss
            </span>
          </button>

          <nav aria-label="Main navigation" className="space-y-1.5">
            {NAV_ITEMS.map(({ id, label, icon: Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => navigate(id)}
                  className={`w-full min-h-[46px] px-4 rounded-2xl flex items-center gap-3 text-sm font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#2B2028] text-[#FAF5F0] border border-[#D6B472]/35'
                      : 'text-[#C4B9C7] border border-transparent hover:bg-[#251F28] hover:text-[#FAF5F0]'
                  }`}
                >
                  <Icon
                    className={`w-4.5 h-4.5 shrink-0 ${
                      active ? 'text-[#D6B472]' : 'text-[#9A8E9D]'
                    }`}
                  />
                  <span>{label}</span>
                </button>
              );
            })}
          </nav>
        </div>

        <div className="space-y-3 pt-6 border-t border-white/10">
          <button
            type="button"
            onClick={() => {
              setCreateTab('generator');
              navigate('create');
            }}
            className="w-full min-h-[46px] px-4 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold hover:bg-[#E1C386] transition-colors whitespace-nowrap cursor-pointer"
          >
            Create New Design
          </button>
          <p className="text-[11px] text-[#9A8E9D] leading-relaxed">
            Developed by Shepherd Zisper Phiri
          </p>
        </div>
      </aside>

      {/* Mobile Compact Header */}
      <header className="lg:hidden sticky top-0 z-30 h-[52px] px-4 bg-[#120F14]/92 backdrop-blur-md border-b border-white/10 flex items-center justify-between">
        <button
          type="button"
          onClick={() => navigate('home')}
          className="font-display text-2xl font-semibold tracking-tight text-[#FAF5F0] whitespace-nowrap cursor-pointer"
        >
          NailBoss
        </button>
        <button
          type="button"
          onClick={() => {
            setCreateTab('generator');
            navigate('create');
          }}
          className="min-h-[36px] px-4 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold whitespace-nowrap cursor-pointer"
        >
          New Design
        </button>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 lg:pl-64 min-h-screen flex flex-col">
        <div className="flex-1 max-w-6xl w-full mx-auto px-4 sm:px-6 lg:px-10 pt-6 lg:pt-10 pb-24 lg:pb-12">
          {section === 'home' && (
            <HomeView
              onNavigate={navigate}
              recentDesigns={savedDesigns}
              favouriteIds={favouriteIds}
              handTone={handTone}
              onChangeHandTone={setHandTone}
              onToggleFavourite={handleToggleFavouriteInspiration}
              onUseInspiration={(item) => loadInspirationIntoStudio(item, 'create', 'generator')}
              onCustomiseHeroLook={handleCustomiseHeroLook}
              onTryInspiration={(item) => loadInspirationIntoStudio(item, 'tryon')}
              onOpenSavedDesign={(design) => handleOpenSavedDesign(design, 'create')}
            />
          )}

          {section === 'create' && (
            <AICreateView
              activeTab={createTab}
              onChangeTab={setCreateTab}
              settings={settings}
              onChangeSettings={setSettings}
              fingers={currentFingers}
              onChangeFingers={pushFingers}
              handTone={handTone}
              onChangeHandTone={setHandTone}
              canUndo={historyState.idx > 0}
              canRedo={historyState.idx < historyState.stack.length - 1}
              onUndo={handleUndo}
              onRedo={handleRedo}
              onResetFingers={handleResetFingers}
              onSaveDesign={handleSaveDesign}
              useHeroHand={useHeroHand}
              onToggleHeroHand={setUseHeroHand}
              onSendToTryOn={(img) => {
                if (img) setTryOnRefImage(img);
                navigate('tryon');
              }}
            />
          )}

          {section === 'tryon' && (
            <VirtualTryOnView
              settings={settings}
              fingers={currentFingers}
              savedDesigns={savedDesigns}
              referenceImageUrl={tryOnRefImage}
              handTone={handTone}
              onChangeHandTone={setHandTone}
              onChangeSettings={(next) => {
                setSettings(next);
                pushFingers(
                  FINGERS_SYNC_FROM_SETTINGS(currentFingers, settings, next)
                );
              }}
              useHeroHand={useHeroHand}
              onToggleHeroHand={setUseHeroHand}
            />
          )}

          {section === 'explore' && (
            <ExploreView
              favouriteIds={favouriteIds}
              handTone={handTone}
              onChangeHandTone={setHandTone}
              onToggleFavourite={handleToggleFavouriteInspiration}
              onGenerateSimilar={(item) =>
                loadInspirationIntoStudio(item, 'create', 'generator')
              }
              onTryDesign={(item) => loadInspirationIntoStudio(item, 'tryon')}
            />
          )}

          {section === 'designs' && (
            <MyDesignsView
              designs={savedDesigns}
              collections={collections}
              handTone={handTone}
              onCreateCollection={handleCreateCollection}
              onRenameDesign={(id, title) =>
                setSavedDesigns((prev) =>
                  prev.map((d) => (d.id === id ? { ...d, title } : d))
                )
              }
              onMoveDesign={(id, collectionId) =>
                setSavedDesigns((prev) =>
                  prev.map((d) => (d.id === id ? { ...d, collectionId } : d))
                )
              }
              onToggleFavouriteDesign={(id) =>
                setSavedDesigns((prev) =>
                  prev.map((d) => (d.id === id ? { ...d, isFavourite: !d.isFavourite } : d))
                )
              }
              onDeleteDesign={(id) =>
                setSavedDesigns((prev) => prev.filter((d) => d.id !== id))
              }
              onEditDesign={(design) => handleOpenSavedDesign(design, 'create')}
              onGenerateVariations={handleGenerateVariations}
              onTryDesign={(design) => handleOpenSavedDesign(design, 'tryon')}
              onOpenCreate={() => {
                setCreateTab('generator');
                navigate('create');
              }}
            />
          )}

          {/* Footer */}
          <footer className="mt-10 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#9A8E9D]">
            <span>NailBoss AI Design Studio</span>
            <span>Developed by Shepherd Zisper Phiri</span>
          </footer>
        </div>
      </main>

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile navigation"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-[#171319]/95 backdrop-blur-md border-t border-white/10 grid grid-cols-5 items-center h-[60px] pb-safe"
      >
        {NAV_ITEMS.map(({ id, shortLabel, icon: Icon }) => {
          const active = section === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate(id)}
              className={`min-h-[48px] flex flex-col items-center justify-center gap-0.5 transition-colors cursor-pointer ${
                active ? 'text-[#FAF5F0]' : 'text-[#9A8E9D]'
              }`}
            >
              <Icon className={`w-5 h-5 ${active ? 'text-[#D6B472]' : ''}`} />
              <span
                className={`text-[10px] tracking-tight ${
                  active ? 'font-semibold' : 'font-medium'
                }`}
              >
                {shortLabel}
              </span>
            </button>
          );
        })}
      </nav>
    </div>
  );
}
