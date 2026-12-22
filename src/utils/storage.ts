import type { DesignCollection, SavedDesign } from '../types/nail.ts';
import { DEFAULT_COLLECTIONS } from '../data/catalog.ts';

const DESIGNS_KEY = 'nailboss_designs_v2';
const COLLECTIONS_KEY = 'nailboss_collections_v2';
const FAV_INSPIRATION_KEY = 'nailboss_fav_inspiration_v2';

export function loadSavedDesigns(): SavedDesign[] {
  try {
    const raw = localStorage.getItem(DESIGNS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveDesigns(designs: SavedDesign[]): void {
  try {
    localStorage.setItem(DESIGNS_KEY, JSON.stringify(designs));
  } catch {
    // Handle storage quota gracefully when storing large base64 images
    const trimmed = designs.map((d, idx) =>
      idx >= 6 && d.imageUrl?.startsWith('data:') ? { ...d, imageUrl: undefined } : d
    );
    try {
      localStorage.setItem(DESIGNS_KEY, JSON.stringify(trimmed));
    } catch {
      // Ignore unrecoverable quota error
    }
  }
}

export function loadCollections(): DesignCollection[] {
  try {
    const raw = localStorage.getItem(COLLECTIONS_KEY);
    if (!raw) return DEFAULT_COLLECTIONS;
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed) && parsed.length > 0) return parsed;
    return DEFAULT_COLLECTIONS;
  } catch {
    return DEFAULT_COLLECTIONS;
  }
}

export function saveCollections(collections: DesignCollection[]): void {
  try {
    localStorage.setItem(COLLECTIONS_KEY, JSON.stringify(collections));
  } catch {
    // Ignore storage error
  }
}

export function loadFavouriteInspirationIds(): string[] {
  try {
    const raw = localStorage.getItem(FAV_INSPIRATION_KEY);
    if (!raw) return ['insp-1', 'insp-2'];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveFavouriteInspirationIds(ids: string[]): void {
  try {
    localStorage.setItem(FAV_INSPIRATION_KEY, JSON.stringify(ids));
  } catch {
    // Ignore storage error
  }
}

const HAND_TONE_KEY = 'nailboss_hand_tone_v1';

export function loadHandTone(): import('../types/nail.ts').HandToneId {
  try {
    const val = localStorage.getItem(HAND_TONE_KEY);
    if (
      val === 'deep-ebony' ||
      val === 'warm-bronze' ||
      val === 'olive-med' ||
      val === 'east-asian' ||
      val === 'fair-rose'
    ) {
      return val;
    }
    return 'deep-ebony';
  } catch {
    return 'deep-ebony';
  }
}

export function saveHandTone(tone: import('../types/nail.ts').HandToneId): void {
  try {
    localStorage.setItem(HAND_TONE_KEY, tone);
  } catch {
    // Ignore storage error
  }
}
