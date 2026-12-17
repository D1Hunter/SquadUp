import type { MapOptions } from 'maplibre-gl';
import {
  MAP_STYLE_URL,
  UKRAINE_BOUNDS,
  UKRAINE_MAX_ZOOM,
  UKRAINE_MIN_ZOOM,
} from '../constants/map';

/**
 * Shared memory-conscious MapLibre options.
 * `compact` applies stricter limits for small, secondary maps (e.g. mini-map on event page).
 */
export function getOptimizedMapOptions(compact = false): Partial<MapOptions> {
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
    attributionControl: false,
  };
}
