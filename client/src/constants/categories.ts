import type { EventCategory } from '../types';

export interface CategoryMeta {
  value: EventCategory;
  label: string;
  emoji: string;
  color: string;
  badgeClass: string;
}

export const EVENT_CATEGORIES: CategoryMeta[] = [
  {
    value: 'sports',
    label: 'Спорт',
    emoji: '⚽',
    color: '#10b981',
    badgeClass: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  {
    value: 'games',
    label: 'Ігри',
    emoji: '🎲',
    color: '#8b5cf6',
    badgeClass: 'bg-violet-500/15 text-violet-300 border-violet-500/30',
  },
  {
    value: 'walks',
    label: 'Прогулянки',
    emoji: '🚶',
    color: '#22c55e',
    badgeClass: 'bg-green-500/15 text-green-300 border-green-500/30',
  },
  {
    value: 'coffee',
    label: 'Кава / Спілкування',
    emoji: '☕',
    color: '#f59e0b',
    badgeClass: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  {
    value: 'party',
    label: 'Вечірки',
    emoji: '🎉',
    color: '#ec4899',
    badgeClass: 'bg-pink-500/15 text-pink-300 border-pink-500/30',
  },
  {
    value: 'tech',
    label: 'ІТ / Нетворкінг',
    emoji: '💻',
    color: '#3b82f6',
    badgeClass: 'bg-blue-500/15 text-blue-300 border-blue-500/30',
  },
  {
    value: 'music',
    label: 'Музика',
    emoji: '🎵',
    color: '#f43f5e',
    badgeClass: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  {
    value: 'travel',
    label: 'Подорожі',
    emoji: '🧭',
    color: '#06b6d4',
    badgeClass: 'bg-cyan-500/15 text-cyan-300 border-cyan-500/30',
  },
  {
    value: 'other',
    label: 'Інше',
    emoji: '✨',
    color: '#94a3b8',
    badgeClass: 'bg-slate-500/15 text-slate-300 border-slate-500/30',
  },
];

export const CATEGORY_MAP: Record<EventCategory, CategoryMeta> =
  EVENT_CATEGORIES.reduce(
    (acc, item) => {
      acc[item.value] = item;
      return acc;
    },
    {} as Record<EventCategory, CategoryMeta>,
  );

// Free OpenFreeMap 2D vector style (lighter on RAM/GPU than 3D liberty, no API key required)
export const MAP_STYLE_URL = 'https://tiles.openfreemap.org/styles/bright';

// Default map center: Kyiv, Ukraine
export const DEFAULT_MAP_CENTER: [number, number] = [30.5234, 50.4501];
export const DEFAULT_MAP_ZOOM = 6;

// Restrict map viewport to Ukraine [SW (lng, lat), NE (lng, lat)]
export const UKRAINE_BOUNDS: [[number, number], [number, number]] = [
  [21.8, 44.0],
  [40.5, 52.7],
];
export const UKRAINE_MIN_ZOOM = 5.2;
export const UKRAINE_MAX_ZOOM = 17;

// Shared memory-conscious MapLibre options
export function getOptimizedMapOptions(compact = false) {
  const dpr = typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1;
  return {
    style: MAP_STYLE_URL,
    minZoom: UKRAINE_MIN_ZOOM,
    maxZoom: UKRAINE_MAX_ZOOM,
    maxBounds: UKRAINE_BOUNDS,
    pixelRatio: compact ? 1 : Math.min(dpr, 1.5),
    maxTileCacheSize: compact ? 10 : 20,
    maxTileCacheZoomLevels: 2,
    dragRotate: false,
    pitchWithRotate: false,
    touchPitch: false,
    refreshExpiredTiles: false,
    fadeDuration: 0,
    collectResourceTiming: false,
    attributionControl: false as const,
  };
}
