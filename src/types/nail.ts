export type NavSection = 'home' | 'create' | 'tryon' | 'explore' | 'designs';

export type NailShape =
  | 'Almond'
  | 'Square'
  | 'Coffin'
  | 'Oval'
  | 'Stiletto'
  | 'Round'
  | 'Squoval';

export type NailLength =
  | 'Extra Short'
  | 'Short'
  | 'Medium'
  | 'Long'
  | 'Extra Long';

export type NailFinish =
  | 'Glossy'
  | 'Matte'
  | 'Chrome'
  | 'Glitter'
  | 'Cat Eye'
  | 'Metallic'
  | 'Velvet';

export type NailArtStyle =
  | 'French Tips'
  | 'Ombré'
  | 'Floral'
  | 'Marble'
  | 'Rhinestones'
  | '3D Art'
  | 'Abstract'
  | 'Minimalist'
  | 'Animal Print'
  | 'Geometric';

export type FingerKey = 'thumb' | 'index' | 'middle' | 'ring' | 'pinky';

export type HandToneId =
  | 'deep-ebony'
  | 'warm-bronze'
  | 'olive-med'
  | 'east-asian'
  | 'fair-rose';

export interface FingerAnchor {
  cx: number;       // percent 0..100 horizontal cuticle center
  cuticleY: number; // percent 0..100 vertical cuticle base
  width: number;    // percent of image width (exact real nail-plate width, sidewall to sidewall)
  bedLen: number;   // percent of image height (exact real bare nail height from cuticle to tip)
  rot: number;      // degrees rotation clockwise matching finger axis
}

export interface HandToneOption {
  id: HandToneId;
  label: string;
  swatch: string;
  imageUrl: string;
  anchors: Record<FingerKey, FingerAnchor>;
}

export type ExploreCategory =
  | 'All'
  | 'Trending'
  | 'French Tips'
  | 'Bridal'
  | 'Minimalist'
  | 'Luxury'
  | 'Colourful'
  | 'Short Nails'
  | 'Long Nails'
  | 'Chrome'
  | 'Seasonal'
  | '3D Nail Art';

export interface FingerNailConfig {
  finger: FingerKey;
  label: string;
  baseColor: string;
  tipColor: string;
  shape: NailShape;
  length: NailLength;
  finish: NailFinish;
  hasFrenchTip: boolean;
  hasGlitter: boolean;
  hasRhinestones: boolean;
  artStyle: NailArtStyle | 'None';
}

export interface NailDesignSettings {
  shape: NailShape;
  length: NailLength;
  finish: NailFinish;
  baseColor: string;
  tipColor: string;
  nailArt: NailArtStyle[];
  prompt: string;
}

export interface SavedDesign {
  id: string;
  title: string;
  prompt: string;
  shape: NailShape;
  length: NailLength;
  finish: NailFinish;
  baseColor: string;
  tipColor: string;
  nailArt: NailArtStyle[];
  fingers: Record<FingerKey, FingerNailConfig>;
  imageUrl?: string;
  collectionId: string;
  createdAt: string;
  isFavourite: boolean;
  source: 'ai-generated' | 'studio-custom' | 'inspiration' | 'explore';
}

export interface DesignCollection {
  id: string;
  name: string;
  createdAt: string;
}

export interface InspirationItem {
  id: string;
  title: string;
  subtitle: string;
  category: Exclude<ExploreCategory, 'All'>;
  secondaryCategories: Exclude<ExploreCategory, 'All'>[];
  shape: NailShape;
  length: NailLength;
  finish: NailFinish;
  baseColor: string;
  tipColor: string;
  nailArt: NailArtStyle[];
  prompt: string;
  imageUrl?: string;
  fingers?: Record<FingerKey, FingerNailConfig>;
  isTrending?: boolean;
  isPopular?: boolean;
}

export interface InspirationAnalysis {
  title: string;
  shape: NailShape;
  length: NailLength;
  finish: NailFinish;
  primaryColor: string;
  accentColor: string;
  colors: Array<{ name: string; hex: string }>;
  nailArt: NailArtStyle[];
  decorativeDetails: string[];
  description: string;
  recreationPrompt: string;
}

export interface AssistantMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  recommendedPrompt?: string;
  suggestedSettings?: {
    shape: NailShape;
    length: NailLength;
    finish: NailFinish;
    baseColor: string;
    tipColor: string;
    nailArt: NailArtStyle[];
  };
  palette?: Array<{ name: string; hex: string }>;
  quickPrompts?: string[];
  timestamp: string;
}
