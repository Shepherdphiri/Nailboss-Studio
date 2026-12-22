import type {
  DesignCollection,
  ExploreCategory,
  FingerAnchor,
  FingerKey,
  FingerNailConfig,
  HandToneOption,
  InspirationItem,
  NailArtStyle,
  NailDesignSettings,
  NailFinish,
  NailLength,
  NailShape,
} from '../types/nail.ts';

export const HERO_IMAGE_URL = '/src/assets/images/inspo_dark_diverse_1797943788989.jpg';

export const HAND_GUIDE_IMAGE_URL = '/assets/aistudio/image_95d2c209.png';

// Calibrated inside the 447x447 hand outline image (pinky left, thumb right).
// When displayed centered at height=96% inside a 1200x896 stage, width=71.68%, left=14.16%, top=2%.
const RAW_GUIDE_ANCHORS: Record<FingerKey, { gx: number; gy: number; gw: number; gbl: number; grot: number }> = {
  pinky:  { gx: 23.8, gy: 36.2, gw: 5.2, gbl: 7.6, grot: -9 },
  ring:   { gx: 36.0, gy: 27.6, gw: 5.7, gbl: 8.2, grot: -4 },
  middle: { gx: 50.6, gy: 22.6, gw: 6.2, gbl: 8.6, grot: 7 },
  index:  { gx: 64.9, gy: 28.4, gw: 5.9, gbl: 8.2, grot: 17 },
  thumb:  { gx: 72.8, gy: 57.6, gw: 5.2, gbl: 7.8, grot: 50 },
};

export function getCameraGuideAnchors(flippedLeftHand: boolean): Record<FingerKey, FingerAnchor> {
  const STAGE_W_PCT = (896 / 1200) * 96; // 71.68%
  const STAGE_LEFT_PCT = (100 - STAGE_W_PCT) / 2; // 14.16%
  const STAGE_TOP_PCT = 2.0;
  const STAGE_H_PCT = 96.0;

  return (Object.keys(RAW_GUIDE_ANCHORS) as FingerKey[]).reduce((acc, key) => {
    const raw = RAW_GUIDE_ANCHORS[key];
    const gx = flippedLeftHand ? 100 - raw.gx : raw.gx;
    acc[key] = {
      cx: Number((STAGE_LEFT_PCT + (gx / 100) * STAGE_W_PCT).toFixed(2)),
      cuticleY: Number((STAGE_TOP_PCT + (raw.gy / 100) * STAGE_H_PCT).toFixed(2)),
      width: Number(((raw.gw / 100) * STAGE_W_PCT).toFixed(2)),
      bedLen: Number(((raw.gbl / 100) * STAGE_H_PCT).toFixed(2)),
      rot: flippedLeftHand ? -raw.grot : raw.grot,
    };
    return acc;
  }, {} as Record<FingerKey, FingerAnchor>);
}

export const HAND_TONE_OPTIONS: HandToneOption[] = [
  {
    id: 'deep-ebony',
    label: 'Deep',
    swatch: '#4E3124',
    imageUrl: '/src/assets/images/hand_deep_ebony_1797943786279.jpg',
    anchors: {
      thumb:  { cx: 33.15, cuticleY: 47.8, width: 2.40, bedLen: 4.9, rot: -19 },
      index:  { cx: 42.0,  cuticleY: 24.5, width: 3.25, bedLen: 4.6, rot: -1 },
      middle: { cx: 50.6,  cuticleY: 20.7, width: 3.45, bedLen: 5.1, rot: 0 },
      ring:   { cx: 57.6,  cuticleY: 25.4, width: 3.25, bedLen: 4.8, rot: 2 },
      pinky:  { cx: 64.7,  cuticleY: 37.1, width: 2.70, bedLen: 4.6, rot: 15 },
    },
  },
  {
    id: 'warm-bronze',
    label: 'Bronze',
    swatch: '#A16E4A',
    imageUrl: '/src/assets/images/hand_warm_bronze_1797943785850.jpg',
    anchors: {
      thumb:  { cx: 36.7,  cuticleY: 43.8, width: 2.30, bedLen: 5.1, rot: -20 },
      index:  { cx: 44.1,  cuticleY: 23.7, width: 3.10, bedLen: 4.6, rot: -1 },
      middle: { cx: 51.0,  cuticleY: 20.1, width: 3.30, bedLen: 4.7, rot: 0 },
      ring:   { cx: 57.2,  cuticleY: 24.8, width: 3.20, bedLen: 4.5, rot: 1 },
      pinky:  { cx: 62.55, cuticleY: 35.4, width: 2.60, bedLen: 4.9, rot: 10 },
    },
  },
  {
    id: 'olive-med',
    label: 'Olive',
    swatch: '#C59A73',
    imageUrl: '/src/assets/images/hand_olive_med_1797943786252.jpg',
    anchors: {
      thumb:  { cx: 32.35, cuticleY: 49.4, width: 2.40, bedLen: 5.5, rot: -20 },
      index:  { cx: 41.5,  cuticleY: 24.1, width: 3.20, bedLen: 5.2, rot: -1 },
      middle: { cx: 50.2,  cuticleY: 20.3, width: 3.55, bedLen: 5.6, rot: 0 },
      ring:   { cx: 57.9,  cuticleY: 24.8, width: 3.40, bedLen: 5.3, rot: 1 },
      pinky:  { cx: 65.2,  cuticleY: 37.4, width: 2.75, bedLen: 5.2, rot: 10 },
    },
  },
  {
    id: 'east-asian',
    label: 'Light',
    swatch: '#E1C0A6',
    imageUrl: '/src/assets/images/hand_east_asian_1797943788607.jpg',
    anchors: {
      thumb:  { cx: 33.0,  cuticleY: 47.9, width: 2.45, bedLen: 6.1, rot: -18 },
      index:  { cx: 42.1,  cuticleY: 21.7, width: 3.35, bedLen: 5.9, rot: 0 },
      middle: { cx: 50.45, cuticleY: 17.5, width: 3.60, bedLen: 6.4, rot: 0 },
      ring:   { cx: 57.8,  cuticleY: 22.4, width: 3.30, bedLen: 5.6, rot: 0 },
      pinky:  { cx: 64.4,  cuticleY: 34.4, width: 2.75, bedLen: 5.4, rot: 8 },
    },
  },
  {
    id: 'fair-rose',
    label: 'Fair',
    swatch: '#F0D3C4',
    imageUrl: '/src/assets/images/hand_fair_rose_1797943788818.jpg',
    anchors: {
      thumb:  { cx: 31.85, cuticleY: 47.9, width: 2.55, bedLen: 6.0, rot: -20 },
      index:  { cx: 41.0,  cuticleY: 22.9, width: 3.35, bedLen: 6.6, rot: -4 },
      middle: { cx: 50.6,  cuticleY: 18.4, width: 3.50, bedLen: 6.4, rot: 0 },
      ring:   { cx: 59.25, cuticleY: 22.8, width: 3.35, bedLen: 6.0, rot: 5 },
      pinky:  { cx: 67.9,  cuticleY: 36.1, width: 2.85, bedLen: 5.4, rot: 17 },
    },
  },
];

export const NAIL_SHAPES: NailShape[] = [
  'Almond',
  'Square',
  'Coffin',
  'Oval',
  'Stiletto',
  'Round',
  'Squoval',
];

export const NAIL_LENGTHS: NailLength[] = [
  'Extra Short',
  'Short',
  'Medium',
  'Long',
  'Extra Long',
];

export const NAIL_FINISHES: NailFinish[] = [
  'Glossy',
  'Matte',
  'Chrome',
  'Glitter',
  'Cat Eye',
  'Metallic',
  'Velvet',
];

export const NAIL_ART_STYLES: NailArtStyle[] = [
  'French Tips',
  'Ombré',
  'Floral',
  'Marble',
  'Rhinestones',
  '3D Art',
  'Abstract',
  'Minimalist',
  'Animal Print',
  'Geometric',
];

export const EXPLORE_CATEGORIES: ExploreCategory[] = [
  'All',
  'Trending',
  'French Tips',
  'Bridal',
  'Minimalist',
  'Luxury',
  'Colourful',
  'Short Nails',
  'Long Nails',
  'Chrome',
  'Seasonal',
  '3D Nail Art',
];

export const CURATED_SWATCHES: Array<{ name: string; hex: string }> = [
  { name: 'Sheer Blush', hex: '#F3D4DE' },
  { name: 'Milky Cream', hex: '#F8EFE8' },
  { name: 'Nude Petal', hex: '#E5BFB8' },
  { name: 'Rose Quartz', hex: '#D99BA8' },
  { name: 'Champagne Gold', hex: '#C9A86A' },
  { name: 'Espresso Plum', hex: '#4A2B36' },
  { name: 'Warm Caramel', hex: '#A6725B' },
  { name: 'Soft Sage', hex: '#A9B8A7' },
  { name: 'French Ivory', hex: '#FDFBF7' },
  { name: 'Lavender Mist', hex: '#CBBAD8' },
  { name: 'Crimson Velvet', hex: '#7D2234' },
  { name: 'Deep Charcoal', hex: '#29242A' },
];

export const FINGERS: Array<{ key: FingerKey; label: string }> = [
  { key: 'thumb', label: 'Thumb' },
  { key: 'index', label: 'Index' },
  { key: 'middle', label: 'Middle' },
  { key: 'ring', label: 'Ring' },
  { key: 'pinky', label: 'Pinky' },
];

export function createUniformFingers(
  config: Partial<Omit<FingerNailConfig, 'finger' | 'label'>>
): Record<FingerKey, FingerNailConfig> {
  const baseColor = config.baseColor ?? '#F3D4DE';
  const tipColor = config.tipColor ?? '#C9A86A';
  const shape = config.shape ?? 'Almond';
  const length = config.length ?? 'Medium';
  const finish = config.finish ?? 'Glossy';
  const hasFrenchTip = config.hasFrenchTip ?? true;
  const hasGlitter = config.hasGlitter ?? false;
  const hasRhinestones = config.hasRhinestones ?? false;
  const artStyle = config.artStyle ?? 'None';

  return FINGERS.reduce((acc, { key, label }) => {
    acc[key] = {
      finger: key,
      label,
      baseColor,
      tipColor,
      shape,
      length,
      finish,
      hasFrenchTip,
      hasGlitter,
      hasRhinestones,
      artStyle,
    };
    return acc;
  }, {} as Record<FingerKey, FingerNailConfig>);
}

export const DEFAULT_DESIGN_SETTINGS: NailDesignSettings = {
  shape: 'Almond',
  length: 'Long',
  finish: 'Glossy',
  baseColor: '#F3D4DE',
  tipColor: '#C9A86A',
  nailArt: ['French Tips', 'Rhinestones'],
  prompt:
    'Create long almond-shaped nails with a nude pink base, champagne gold French tips, delicate pearls, and subtle glitter.',
};

export const DEFAULT_COLLECTIONS: DesignCollection[] = [
  { id: 'col-favourites', name: 'My Favourites', createdAt: '2026-12-01T10:00:00.000Z' },
  { id: 'col-wedding', name: 'Wedding Ideas', createdAt: '2026-12-02T10:00:00.000Z' },
  { id: 'col-birthday', name: 'Birthday Nails', createdAt: '2026-12-03T10:00:00.000Z' },
  { id: 'col-everyday', name: 'Everyday Looks', createdAt: '2026-12-04T10:00:00.000Z' },
  { id: 'col-summer', name: 'Summer Designs', createdAt: '2026-12-05T10:00:00.000Z' },
];

export const EXPLORE_INSPIRATION: InspirationItem[] = [
  {
    id: 'insp-dark-chrome',
    title: 'Velvet Rose Chrome French',
    subtitle: 'Melanin glow · Rose-gold mirror tips · Pearls',
    category: 'Trending',
    secondaryCategories: ['French Tips', 'Luxury', 'Chrome', 'Long Nails'],
    shape: 'Almond',
    length: 'Long',
    finish: 'Chrome',
    baseColor: '#DFB6B2',
    tipColor: '#C99B87',
    nailArt: ['French Tips', 'Rhinestones'],
    prompt:
      'Long almond-shaped nails on deep rich brown skin with a sheer glossy blush base, luminous rose-gold mirror chrome French tips, and pearl and micro rhinestone clusters on the ring finger.',
    imageUrl: '/src/assets/images/inspo_dark_diverse_1797943788989.jpg',
    isTrending: true,
    isPopular: true,
  },
  {
    id: 'insp-1',
    title: 'Champagne Gold French',
    subtitle: 'Nude pink base · Micro gold edge · Pearl accent',
    category: 'Trending',
    secondaryCategories: ['French Tips', 'Luxury', 'Long Nails'],
    shape: 'Almond',
    length: 'Long',
    finish: 'Glossy',
    baseColor: '#F2CFD6',
    tipColor: '#C9A86A',
    nailArt: ['French Tips', 'Rhinestones'],
    prompt:
      'Long almond-shaped nails with a sheer nude pink glossy base, delicate champagne gold French tips, tiny freshwater pearls near the cuticle, and subtle micro shimmer.',
    imageUrl: '/src/assets/images/hero_nail_studio_1797942838958.jpg',
    isTrending: true,
    isPopular: true,
  },
  {
    id: 'insp-2',
    title: 'Ivory Pearl Bridal',
    subtitle: 'Milky blush glaze · Double-line French · Pearls',
    category: 'Bridal',
    secondaryCategories: ['French Tips', 'Minimalist', 'Trending'],
    shape: 'Oval',
    length: 'Medium',
    finish: 'Glossy',
    baseColor: '#F6E3E4',
    tipColor: '#FDFBF7',
    nailArt: ['French Tips', 'Minimalist'],
    prompt:
      'Medium oval bridal nails with a sheer milky blush pink glaze, ultra-fine ivory and champagne gold double French tips, and a delicate trio of white pearls on the ring finger.',
    imageUrl: '/src/assets/images/style_bridal_pearl_1797942839879.jpg',
    isTrending: true,
    isPopular: true,
  },
  {
    id: 'insp-3',
    title: 'Rose Gold Mirror Chrome',
    subtitle: 'High-shine metallic glaze · Sculpted almond',
    category: 'Chrome',
    secondaryCategories: ['Luxury', 'Trending', 'Long Nails'],
    shape: 'Almond',
    length: 'Long',
    finish: 'Chrome',
    baseColor: '#DFB6A5',
    tipColor: '#C9A86A',
    nailArt: ['Minimalist'],
    prompt:
      'Long almond nails coated in seamless warm champagne rose-gold mirror chrome powder with soft luminous studio reflections and crisp manicured cuticles.',
    imageUrl: '/src/assets/images/style_velvet_chrome_1797942841693.jpg',
    isTrending: true,
    isPopular: true,
  },
  {
    id: 'insp-4',
    title: 'Espresso Velvet Cat Eye',
    subtitle: 'Deep plum magnetic gleam · Tapered coffin',
    category: 'Seasonal',
    secondaryCategories: ['Luxury', 'Long Nails'],
    shape: 'Coffin',
    length: 'Medium',
    finish: 'Cat Eye',
    baseColor: '#4A2B36',
    tipColor: '#D6A4B3',
    nailArt: ['Minimalist'],
    prompt:
      'Medium coffin-shaped nails in deep espresso-plum velvet magnetic cat eye polish with a luminous diagonal silk light stripe catching warm light.',
    imageUrl: '/src/assets/images/style_cat_eye_burgundy_1797942842558.jpg',
    isTrending: true,
    isPopular: true,
  },
  {
    id: 'insp-5',
    title: 'Pressed Daisy Cream',
    subtitle: 'Short squoval · Gold leaf flecks · Micro florals',
    category: 'Minimalist',
    secondaryCategories: ['Short Nails', 'Bridal'],
    shape: 'Squoval',
    length: 'Short',
    finish: 'Glossy',
    baseColor: '#F5E9DC',
    tipColor: '#C9A86A',
    nailArt: ['Floral', 'Minimalist'],
    prompt:
      'Short neat squoval nails with a sheer warm cream milky base accented by delicate hand-painted white micro daisies and floating champagne gold leaf flecks.',
    imageUrl: '/src/assets/images/style_minimalist_floral_1797942842560.jpg',
    isTrending: true,
    isPopular: true,
  },
  {
    id: 'insp-6',
    title: 'Sculpted Water Ripple 3D',
    subtitle: 'Blush jelly · Clear 3D gel · Gold swirl',
    category: '3D Nail Art',
    secondaryCategories: ['Luxury', 'Long Nails', 'Trending'],
    shape: 'Almond',
    length: 'Long',
    finish: 'Glossy',
    baseColor: '#ECC7D0',
    tipColor: '#C9A86A',
    nailArt: ['3D Art', 'Abstract', 'Rhinestones'],
    prompt:
      'Long almond translucent blush pink jelly nails featuring clear sculpted 3D water-ripple builder gel textures, raised metallic gold chrome swirls, and micro champagne rhinestones.',
    imageUrl: '/src/assets/images/style_3d_sculptural_1797942843466.jpg',
    isTrending: true,
    isPopular: true,
  },
  {
    id: 'insp-7',
    title: 'Aura Blush Ombré',
    subtitle: 'Soft airbrushed rose centre · Glossy finish',
    category: 'Colourful',
    secondaryCategories: ['Minimalist', 'Trending'],
    shape: 'Almond',
    length: 'Medium',
    finish: 'Glossy',
    baseColor: '#F9ECEF',
    tipColor: '#E18DA8',
    nailArt: ['Ombré', 'Minimalist'],
    prompt:
      'Medium almond nails with a translucent milky cream base and a soft airbrushed rosy blush aura gradient blooming softly at the centre of each nail.',
    imageUrl: '/src/assets/images/inspo_aura_blush_ombre_1797945518293.jpg',
    fingers: {
      ...createUniformFingers({
        baseColor: '#F9ECEF',
        tipColor: '#E18DA8',
        shape: 'Almond',
        length: 'Medium',
        finish: 'Glossy',
        hasFrenchTip: false,
        artStyle: 'Ombré',
      }),
    },
  },
  {
    id: 'insp-8',
    title: 'Modern Sage & Gold Line',
    subtitle: 'Short square · Negative space · Geometric foil',
    category: 'Short Nails',
    secondaryCategories: ['Minimalist', 'Colourful'],
    shape: 'Square',
    length: 'Short',
    finish: 'Matte',
    baseColor: '#B3C2B0',
    tipColor: '#C9A86A',
    nailArt: ['Geometric', 'Minimalist'],
    prompt:
      'Short square matte soft sage green nails paired with a sheer nude accent nail crossed by a crisp geometric champagne gold foil line.',
    imageUrl: '/src/assets/images/inspo_sage_gold_matte_1797945517540.jpg',
    fingers: {
      ...createUniformFingers({
        baseColor: '#B3C2B0',
        tipColor: '#C9A86A',
        shape: 'Square',
        length: 'Short',
        finish: 'Matte',
        hasFrenchTip: false,
        artStyle: 'Geometric',
      }),
      ring: {
        finger: 'ring',
        label: 'Ring',
        baseColor: '#F6EDE6',
        tipColor: '#C9A86A',
        shape: 'Square',
        length: 'Short',
        finish: 'Matte',
        hasFrenchTip: true,
        hasGlitter: false,
        hasRhinestones: false,
        artStyle: 'Geometric',
      },
    },
  },
  {
    id: 'insp-9',
    title: 'Caramel Tortoise Luxe',
    subtitle: 'Amber marble swirl · High gloss · Micro gold rim',
    category: 'Seasonal',
    secondaryCategories: ['Luxury', 'French Tips'],
    shape: 'Coffin',
    length: 'Long',
    finish: 'Glossy',
    baseColor: '#A66F4D',
    tipColor: '#3B2318',
    nailArt: ['Animal Print', 'Marble'],
    prompt:
      'Long coffin nails combining rich translucent amber tortoiseshell animal-print marbling on the ring and index nails with glossy warm caramel and deep espresso tips.',
    imageUrl: '/src/assets/images/inspo_caramel_tortoise_luxe_1797945519316.jpg',
    fingers: {
      ...createUniformFingers({
        baseColor: '#A66F4D',
        tipColor: '#3B2318',
        shape: 'Coffin',
        length: 'Long',
        finish: 'Glossy',
        hasFrenchTip: false,
        artStyle: 'Animal Print',
      }),
      thumb: {
        finger: 'thumb',
        label: 'Thumb',
        baseColor: '#F4E5D8',
        tipColor: '#7B472B',
        shape: 'Coffin',
        length: 'Long',
        finish: 'Glossy',
        hasFrenchTip: true,
        hasGlitter: false,
        hasRhinestones: false,
        artStyle: 'None',
      },
    },
  },
  {
    id: 'insp-10',
    title: 'Lavender Silk Velvet',
    subtitle: 'Shimmering soft lilac · Round short comfort',
    category: 'Colourful',
    secondaryCategories: ['Short Nails', 'Chrome'],
    shape: 'Round',
    length: 'Short',
    finish: 'Velvet',
    baseColor: '#CCB9DB',
    tipColor: '#F7DCE5',
    nailArt: ['Minimalist'],
    prompt:
      'Short round nails finished in pearlescent soft lavender velvet shimmer polish that shifts gently between cool lilac and warm blush under daylight.',
    imageUrl: '/src/assets/images/inspo_lavender_silk_velvet_1797945518976.jpg',
    fingers: createUniformFingers({
      baseColor: '#CCB9DB',
      tipColor: '#F7DCE5',
      shape: 'Round',
      length: 'Short',
      finish: 'Velvet',
      hasFrenchTip: false,
      hasGlitter: true,
      artStyle: 'None',
    }),
  },
  {
    id: 'insp-11',
    title: 'Crimson Velvet Stiletto',
    subtitle: 'Bold deep ruby · Crystal ring accent',
    category: 'Long Nails',
    secondaryCategories: ['Luxury', 'Seasonal'],
    shape: 'Stiletto',
    length: 'Extra Long',
    finish: 'Velvet',
    baseColor: '#7D2234',
    tipColor: '#C9A86A',
    nailArt: ['Rhinestones'],
    prompt:
      'Extra long stiletto nails painted in deep ruby crimson velvet finish with a cascading cluster of champagne micro rhinestones along the ring nail cuticle.',
    imageUrl: '/src/assets/images/inspo_crimson_velvet_stiletto_1797945520891.jpg',
    fingers: {
      ...createUniformFingers({
        baseColor: '#7D2234',
        tipColor: '#C9A86A',
        shape: 'Stiletto',
        length: 'Extra Long',
        finish: 'Velvet',
        hasFrenchTip: false,
        hasRhinestones: false,
        artStyle: 'None',
      }),
      ring: {
        finger: 'ring',
        label: 'Ring',
        baseColor: '#7D2234',
        tipColor: '#C9A86A',
        shape: 'Stiletto',
        length: 'Extra Long',
        finish: 'Velvet',
        hasFrenchTip: false,
        hasGlitter: true,
        hasRhinestones: true,
        artStyle: 'Rhinestones',
      },
    },
  },
  {
    id: 'insp-12',
    title: 'Rose Marble Atelier',
    subtitle: 'Soft alabaster stone · Veined gold foil',
    category: 'Luxury',
    secondaryCategories: ['Bridal', 'French Tips'],
    shape: 'Oval',
    length: 'Medium',
    finish: 'Glossy',
    baseColor: '#F8EFEA',
    tipColor: '#C9A86A',
    nailArt: ['Marble', 'Abstract'],
    prompt:
      'Medium oval nails styled with soft translucent alabaster and blush rose-quartz marble veining traced with delicate champagne gold foil threads.',
    imageUrl: '/src/assets/images/inspo_rose_marble_atelier_1797945520850.jpg',
    fingers: createUniformFingers({
      baseColor: '#F8EFEA',
      tipColor: '#C9A86A',
      shape: 'Oval',
      length: 'Medium',
      finish: 'Glossy',
      hasFrenchTip: true,
      hasGlitter: false,
      artStyle: 'Marble',
    }),
  },
];

export const PROMPT_STARTERS: string[] = [
  'Long almond nails with nude pink base, gold French tips, pearls, and subtle glitter',
  'Short milky white squoval nails with micro daisy petals and gold leaf flecks',
  'Medium coffin espresso-plum velvet cat eye nails with a diagonal silk shimmer',
  'Translucent blush jelly nails with clear 3D water ripples and champagne rhinestones',
];
