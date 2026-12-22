import React, { useState } from 'react';
import {
  Camera,
  Check,
  Download,
  FolderPlus,
  Heart,
  Pencil,
  Share2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import type { DesignCollection, HandToneId, SavedDesign } from '../types/nail.ts';
import { HAND_TONE_OPTIONS } from '../data/catalog.ts';
import { EditorialImage } from './EditorialImage.tsx';
import { RealHandPreview } from './RealHandPreview.tsx';
import {
  downloadDataUrl,
  renderRealHandNailSetToPngDataUrl,
  shareDesignInfo,
} from '../utils/imageTools.ts';

interface MyDesignsViewProps {
  designs: SavedDesign[];
  collections: DesignCollection[];
  handTone: HandToneId;
  onCreateCollection: (name: string) => void;
  onRenameDesign: (id: string, title: string) => void;
  onMoveDesign: (id: string, collectionId: string) => void;
  onToggleFavouriteDesign: (id: string) => void;
  onDeleteDesign: (id: string) => void;
  onEditDesign: (design: SavedDesign) => void;
  onGenerateVariations: (design: SavedDesign) => void;
  onTryDesign: (design: SavedDesign) => void;
  onOpenCreate: () => void;
}

export const MyDesignsView: React.FC<MyDesignsViewProps> = ({
  designs,
  collections,
  handTone,
  onCreateCollection,
  onRenameDesign,
  onMoveDesign,
  onToggleFavouriteDesign,
  onDeleteDesign,
  onEditDesign,
  onGenerateVariations,
  onTryDesign,
  onOpenCreate,
}) => {
  const [selectedCollection, setSelectedCollection] = useState<string>('all');
  const [newCollectionName, setNewCollectionName] = useState('');
  const [showCollectionForm, setShowCollectionForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState('');
  const [statusNote, setStatusNote] = useState<string | null>(null);

  const activeHand = HAND_TONE_OPTIONS.find((t) => t.id === handTone) ?? HAND_TONE_OPTIONS[0];

  const visibleDesigns = designs.filter((d) => {
    if (selectedCollection === 'all') return true;
    if (selectedCollection === 'col-favourites')
      return d.isFavourite || d.collectionId === 'col-favourites';
    return d.collectionId === selectedCollection;
  });

  const handleCreateCollection = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = newCollectionName.trim();
    if (!trimmed) return;
    onCreateCollection(trimmed);
    setNewCollectionName('');
    setShowCollectionForm(false);
    setStatusNote(`Created collection "${trimmed}".`);
    setTimeout(() => setStatusNote(null), 2600);
  };

  const handleDownload = async (design: SavedDesign) => {
    const filename = `${
      design.title.toLowerCase().replace(/[^a-z0-9]+/g, '-') || 'nailboss-design'
    }.png`;
    if (design.imageUrl) {
      downloadDataUrl(design.imageUrl, filename);
    } else {
      const pngUrl = await renderRealHandNailSetToPngDataUrl(activeHand, design.fingers);
      if (pngUrl) downloadDataUrl(pngUrl, filename);
    }
    setStatusNote('Design downloaded.');
    setTimeout(() => setStatusNote(null), 2200);
  };

  const handleShare = async (design: SavedDesign) => {
    const msg = await shareDesignInfo(
      design.title,
      `${design.length} ${design.shape} · ${design.finish} — ${design.prompt}`
    );
    setStatusNote(msg);
    setTimeout(() => setStatusNote(null), 2600);
  };

  return (
    <div className="space-y-8 pb-12">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div className="space-y-2">
          <p className="text-xs font-medium tracking-[0.18em] uppercase text-[#D6B472]">
            Personal Library
          </p>
          <h1 className="text-3xl sm:text-4xl font-semibold text-[#FAF5F0]">My Designs</h1>
          <p className="text-sm text-[#C4B9C7]">
            Saved locally in your browser so your looks stay ready whenever you return.
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCollectionForm((v) => !v)}
          className="min-h-[44px] px-5 rounded-full bg-[#1C171E] border border-white/15 text-[#FAF5F0] text-xs font-medium inline-flex items-center gap-2 hover:border-[#D6B472] transition-colors self-start sm:self-auto whitespace-nowrap cursor-pointer"
        >
          <FolderPlus className="w-4 h-4 text-[#D6B472]" />
          New Collection
        </button>
      </div>

      {statusNote && (
        <div className="rounded-2xl bg-[#2B2028] border border-[#D6B472]/40 px-4 py-3 text-xs font-medium text-[#FAF5F0]">
          {statusNote}
        </div>
      )}

      {showCollectionForm && (
        <form
          onSubmit={handleCreateCollection}
          className="bg-[#1C171E] rounded-3xl p-5 border border-white/12 flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={newCollectionName}
            onChange={(e) => setNewCollectionName(e.target.value)}
            placeholder="Collection name (e.g. Holiday Nails, Gala Night)"
            className="flex-1 min-h-[44px] px-4 rounded-full bg-[#151117] border border-white/12 text-sm text-[#FAF5F0] placeholder:text-[#9A8E9D] focus:border-[#D6B472] focus:outline-none"
          />
          <div className="flex gap-2">
            <button
              type="submit"
              className="min-h-[44px] px-5 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              Create
            </button>
            <button
              type="button"
              onClick={() => setShowCollectionForm(false)}
              className="min-h-[44px] px-4 rounded-full bg-[#251F28] text-[#FAF5F0] text-xs font-medium cursor-pointer whitespace-nowrap"
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* Collection Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2">
        <button
          type="button"
          onClick={() => setSelectedCollection('all')}
          className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
            selectedCollection === 'all'
              ? 'bg-[#D6B472] text-[#19141B] font-semibold'
              : 'bg-[#1C171E] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50'
          }`}
        >
          All Designs ({designs.length})
        </button>
        {collections.map((col) => {
          const count =
            col.id === 'col-favourites'
              ? designs.filter((d) => d.isFavourite || d.collectionId === col.id).length
              : designs.filter((d) => d.collectionId === col.id).length;
          const active = selectedCollection === col.id;
          return (
            <button
              key={col.id}
              type="button"
              onClick={() => setSelectedCollection(col.id)}
              className={`min-h-[40px] px-4 py-1.5 rounded-full text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer ${
                active
                  ? 'bg-[#D6B472] text-[#19141B] font-semibold'
                  : 'bg-[#1C171E] text-[#C4B9C7] border border-white/10 hover:border-[#D6B472]/50'
              }`}
            >
              {col.name} ({count})
            </button>
          );
        })}
      </div>

      {/* Design Cards */}
      {visibleDesigns.length === 0 ? (
        <div className="bg-[#1C171E] rounded-3xl p-12 text-center border border-white/10 space-y-4">
          <Sparkles className="w-8 h-8 text-[#D6B472] mx-auto" strokeWidth={1.5} />
          <div className="space-y-1">
            <h2 className="font-display text-2xl font-semibold text-[#FAF5F0]">
              No saved designs in this collection yet
            </h2>
            <p className="text-sm text-[#9A8E9D] max-w-md mx-auto">
              Design a custom set in AI Create or the 5-Nail Studio and save it here to organise,
              rename, download, or share.
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenCreate}
            className="min-h-[46px] px-6 rounded-full bg-[#D6B472] text-[#19141B] text-sm font-semibold hover:bg-[#E1C386] transition-colors cursor-pointer"
          >
            Create New Design
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {visibleDesigns.map((design) => (
            <article
              key={design.id}
              className="bg-[#1C171E] rounded-3xl overflow-hidden border border-white/10 flex flex-col"
            >
              <div className="relative aspect-[4/3] bg-[#151117] overflow-hidden">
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
                <button
                  type="button"
                  onClick={() => onToggleFavouriteDesign(design.id)}
                  aria-label="Toggle favourite"
                  className="absolute top-3 right-3 min-w-[44px] min-h-[44px] rounded-full bg-[#120F14]/82 backdrop-blur-sm border border-white/15 flex items-center justify-center cursor-pointer"
                >
                  <Heart
                    className={`w-4 h-4 ${
                      design.isFavourite ? 'fill-[#F29CB4] text-[#F29CB4]' : 'text-[#FAF5F0]'
                    }`}
                  />
                </button>
              </div>

              <div className="p-5 flex-1 flex flex-col justify-between gap-4">
                <div className="space-y-2">
                  {editingId === design.id ? (
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        value={editingTitle}
                        onChange={(e) => setEditingTitle(e.target.value)}
                        className="flex-1 min-h-[38px] px-3 rounded-full bg-[#151117] border border-[#D6B472] text-sm text-[#FAF5F0]"
                        autoFocus
                      />
                      <button
                        type="button"
                        onClick={() => {
                          if (editingTitle.trim()) onRenameDesign(design.id, editingTitle.trim());
                          setEditingId(null);
                        }}
                        aria-label="Save name"
                        className="min-w-[38px] min-h-[38px] rounded-full bg-[#D6B472] text-[#19141B] flex items-center justify-center cursor-pointer"
                      >
                        <Check className="w-4 h-4" />
                      </button>
                    </div>
                  ) : (
                    <div className="flex items-start justify-between gap-2">
                      <h3 className="font-display text-2xl font-semibold text-[#FAF5F0] leading-tight">
                        {design.title}
                      </h3>
                      <button
                        type="button"
                        onClick={() => {
                          setEditingId(design.id);
                          setEditingTitle(design.title);
                        }}
                        aria-label={`Rename ${design.title}`}
                        className="min-w-[34px] min-h-[34px] rounded-full hover:bg-[#251F28] flex items-center justify-center text-[#9A8E9D] shrink-0 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}

                  <p className="text-xs text-[#D6B472]">
                    {design.shape} · {design.length} · {design.finish}
                  </p>
                  <p className="text-xs text-[#C4B9C7] line-clamp-2">{design.prompt}</p>

                  <select
                    aria-label="Move to collection"
                    value={design.collectionId}
                    onChange={(e) => onMoveDesign(design.id, e.target.value)}
                    className="w-full min-h-[38px] px-3 rounded-full bg-[#151117] border border-white/12 text-xs text-[#FAF5F0] mt-1 cursor-pointer"
                  >
                    {collections.map((c) => (
                      <option key={c.id} value={c.id}>
                        Collection: {c.name}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-2">
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => onEditDesign(design)}
                      className="min-h-[40px] px-3 rounded-full bg-[#D6B472] text-[#19141B] text-xs font-semibold hover:bg-[#E1C386] transition-colors cursor-pointer"
                    >
                      Edit in Studio
                    </button>
                    <button
                      type="button"
                      onClick={() => onTryDesign(design)}
                      className="min-h-[40px] px-3 rounded-full bg-[#251F28] text-[#FAF5F0] border border-white/12 text-xs font-medium hover:border-[#F7DCE5]/60 transition-colors inline-flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Camera className="w-3.5 h-3.5" />
                      Try On
                    </button>
                  </div>
                  <div className="flex items-center justify-between pt-1 border-t border-white/10">
                    <button
                      type="button"
                      onClick={() => onGenerateVariations(design)}
                      className="min-h-[38px] px-2.5 text-xs font-medium text-[#D6B472] hover:text-[#FAF5F0] transition-colors cursor-pointer"
                    >
                      Variations
                    </button>
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => handleDownload(design)}
                        aria-label={`Download ${design.title}`}
                        className="min-w-[38px] min-h-[38px] rounded-full hover:bg-[#251F28] flex items-center justify-center text-[#FAF5F0] cursor-pointer"
                      >
                        <Download className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleShare(design)}
                        aria-label={`Share ${design.title}`}
                        className="min-w-[38px] min-h-[38px] rounded-full hover:bg-[#251F28] flex items-center justify-center text-[#FAF5F0] cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteDesign(design.id)}
                        aria-label={`Delete ${design.title}`}
                        className="min-w-[38px] min-h-[38px] rounded-full hover:bg-[#2B2028] flex items-center justify-center text-[#F29CB4] cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
};
