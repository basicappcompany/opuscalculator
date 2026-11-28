import type { Category } from './types';

/** One line icon per category (24-unit stroke paths) and a tile colour, cycled so neighbours differ. Decoration only. */
export const CATEGORY_ICON_PATH: Record<Category, string> = {
  finance: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 7v10M9.5 9.8c0-1 1-1.6 2.5-1.6s2.5.6 2.5 1.6-1 1.4-2.5 1.6-2.5.6-2.5 1.6 1 1.6 2.5 1.6 2.5-.6 2.5-1.6',
  health: 'M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z',
  math: 'M5 7h6M8 4v6M14 7h5M5 17h14M5 20h14',
  conversion: 'M4 8h13l-3-3M20 16H7l3 3',
  'everyday-life': 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  food: 'M4 12h16a8 8 0 0 1-16 0zM9 8c0-2 2-2 2-4M14 8c0-2 2-2 2-4',
  physics: 'M12 11a1 1 0 1 0 0 2 1 1 0 0 0 0-2zM3 12c0-3 4-5 9-5s9 2 9 5-4 5-9 5-9-2-9-5z',
  sports: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18',
  statistics: 'M5 20V10M12 20V4M19 20v-7',
  chemistry: 'M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3',
  biology: 'M8 3c0 6 8 6 8 12s-8 6-8 6M16 3c0 6-8 6-8 12M9 8h6M9 16h6',
  construction: 'M4 20h16M6 20V9l6-5 6 5v11M10 20v-6h4v6',
  ecology: 'M5 19c0-9 5-14 14-14 0 9-5 14-14 14zM5 19l7-7',
  other: 'M6 12h.01M12 12h.01M18 12h.01',
};

export const TILE_COLOURS = ['bg-pop-sun', 'bg-pop-pink', 'bg-pop-sky', 'bg-pop-mint', 'bg-pop-lilac', 'bg-pop-peach'] as const;
