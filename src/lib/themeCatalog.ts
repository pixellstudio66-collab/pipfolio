import grapeDusk from '@/assets/grape-dusk.mp4.asset.json';

export const backgroundCatalog = [
  { id: 'hero-grape-dusk', label: 'Grape Dusk', video: grapeDusk.url, image: undefined },
  { id: 'hero-moonlit', label: 'Moonlit Jungle', image: '/themes/moonlit-jungle.jpg', video: undefined },
  { id: 'hero-storm', label: 'Storm Valley', image: '/themes/storm-valley.jpg', video: undefined },
  { id: 'hero-twilight', label: 'Twilight Forest', image: '/themes/twilight-forest.jpg', video: undefined },
  { id: 'hero-hills', label: 'Moonlit Hills', image: '/themes/moonlit-hills.jpg', video: undefined },
  { id: 'hero-anime-purple', label: 'Anime Moon Purple', image: '/themes/anime-moon-purple.jpg', video: undefined },
];
export const effectCatalog = [
  { id: 'none', label: 'No effect' },
  { id: 'pipfolio-neon', label: 'Pipfolio Neon' },
  { id: 'warp-shader', label: 'Dark Fluid' },
  { id: 'falling-pattern', label: 'Liquid Rain' },
  { id: 'circles-violet', label: 'Violet Circles' },
  { id: 'circles-purple', label: 'Purple Circles' },
];
const allowed = new Set([...backgroundCatalog, ...effectCatalog].map(item => item.id));
export const normalizeBackground = (id: string | null) => id && allowed.has(id) ? id : 'none';