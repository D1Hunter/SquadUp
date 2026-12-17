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
