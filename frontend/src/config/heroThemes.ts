export interface HeroTheme {
  id: string;
  label: string;
  image: string;
  /** CSS object-position to keep portrait focal points (eyes/face) framed */
  imagePosition: string;
  /** Primary accent color replacing --salmon on the main page */
  salmon: string;
  salmonRgb: string;
  /** Deeper shade for gradients & hover states */
  salmonDeep: string;
  salmonDeepRgb: string;
  /** Soft luminous highlight shade for glows & sparkles */
  salmonSoft: string;
  salmonSoftRgb: string;
  /** High-contrast editorial text tint (eyebrow, links) */
  salmonInk: string;
  /** Throw-sparkle colors matching this theme */
  sparkleColors: [string, string, string, string];
}

/**
 * Configurable rotation interval (in milliseconds) for the main-page hero
 * background image and its synchronized accent color theme.
 */
export const HERO_ROTATION_INTERVAL_MS = 30_000;

/**
 * Main-page hero themes paired with images in /public/hero_background/.
 * Starts with salmon_default.jpg and cycles every HERO_ROTATION_INTERVAL_MS.
 * Edit colors or order here anytime to customize the main-page theme rotation.
 */
export const HERO_THEMES: HeroTheme[] = [
  {
    id: 'salmon',
    label: 'Soft Salmon',
    image: '/hero_background/salmon_default.jpg',
    imagePosition: 'center 24%',
    salmon: '#E87A6A',
    salmonRgb: '232, 122, 106',
    salmonDeep: '#D4655C',
    salmonDeepRgb: '212, 101, 92',
    salmonSoft: '#F5A495',
    salmonSoftRgb: '245, 164, 149',
    salmonInk: '#B25F52',
    sparkleColors: ['#F7D9A8', '#F49D8F', '#FFF7EC', '#E87A6A'],
  },
  {
    id: 'light_green',
    label: 'Botanical Sage',
    image: '/hero_background/light_green.jpg',
    imagePosition: 'center 32%',
    salmon: '#4F9A6E',
    salmonRgb: '79, 154, 110',
    salmonDeep: '#3B7D56',
    salmonDeepRgb: '59, 125, 86',
    salmonSoft: '#88C9A1',
    salmonSoftRgb: '136, 201, 161',
    salmonInk: '#2F6B48',
    sparkleColors: ['#B7E5C6', '#88C9A1', '#F5FFF8', '#4F9A6E'],
  },
  {
    id: 'light_brown',
    label: 'Warm Caramel',
    image: '/hero_background/light_brown.jpg',
    imagePosition: 'center 35%',
    salmon: '#B67A4B',
    salmonRgb: '182, 122, 75',
    salmonDeep: '#996136',
    salmonDeepRgb: '153, 97, 54',
    salmonSoft: '#DDA97E',
    salmonSoftRgb: '221, 169, 126',
    salmonInk: '#855029',
    sparkleColors: ['#F2D3B1', '#DDA97E', '#FFF9F2', '#B67A4B'],
  },
  {
    id: 'magenta',
    label: 'Velvet Rose Magenta',
    image: '/hero_background/magenta.jpg',
    imagePosition: 'center 26%',
    salmon: '#D15B82',
    salmonRgb: '209, 91, 130',
    salmonDeep: '#B44369',
    salmonDeepRgb: '180, 67, 105',
    salmonSoft: '#EE9BB7',
    salmonSoftRgb: '238, 155, 183',
    salmonInk: '#9E345A',
    sparkleColors: ['#F7C5D6', '#EE9BB7', '#FFF5F8', '#D15B82'],
  },
  {
    id: 'light_gray',
    label: 'Pearl Slate',
    image: '/hero_background/light_gray.jpg',
    imagePosition: 'center 42%',
    salmon: '#7E8791',
    salmonRgb: '126, 135, 145',
    salmonDeep: '#636C76',
    salmonDeepRgb: '99, 108, 118',
    salmonSoft: '#B5BFC9',
    salmonSoftRgb: '181, 191, 201',
    salmonInk: '#535C66',
    sparkleColors: ['#DFE6ED', '#B5BFC9', '#FFFFFF', '#8D97A2'],
  },
  {
    id: 'black',
    label: 'Velvet Obsidian',
    image: '/hero_background/black.jpg',
    imagePosition: 'center 26%',
    salmon: '#2F343A',
    salmonRgb: '47, 52, 58',
    salmonDeep: '#1E2226',
    salmonDeepRgb: '30, 34, 38',
    salmonSoft: '#707985',
    salmonSoftRgb: '112, 121, 133',
    salmonInk: '#24282E',
    sparkleColors: ['#DCE2E8', '#9BA5B0', '#FFFFFF', '#535C66'],
  },
];

const THEME_CSS_KEYS = [
  '--salmon',
  '--salmon-rgb',
  '--salmon-deep',
  '--salmon-deep-rgb',
  '--salmon-soft',
  '--salmon-soft-rgb',
  '--salmon-ink',
] as const;

export function applyMainPageTheme(theme: HeroTheme): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement.style;
  root.setProperty('--salmon', theme.salmon);
  root.setProperty('--salmon-rgb', theme.salmonRgb);
  root.setProperty('--salmon-deep', theme.salmonDeep);
  root.setProperty('--salmon-deep-rgb', theme.salmonDeepRgb);
  root.setProperty('--salmon-soft', theme.salmonSoft);
  root.setProperty('--salmon-soft-rgb', theme.salmonSoftRgb);
  root.setProperty('--salmon-ink', theme.salmonInk);
}

export function resetMainPageTheme(): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement.style;
  for (const key of THEME_CSS_KEYS) {
    root.removeProperty(key);
  }
}
