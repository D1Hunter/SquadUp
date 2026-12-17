import type { Feature, Polygon } from 'geojson';

/**
 * Generates a GeoJSON Polygon approximating a circle on Earth's surface
 * for rendering an approximate location zone in MapLibre GL JS.
 */
export function createCircleGeoJSON(
  lat: number,
  lng: number,
  radiusMeters: number,
  points = 64,
): Feature<Polygon> {
  const coords: [number, number][] = [];
  const earthRadius = 6378137;
  const latRad = (lat * Math.PI) / 180;

  for (let i = 0; i <= points; i++) {
    const angle = (i / points) * 2 * Math.PI;
    const dx = radiusMeters * Math.cos(angle);
    const dy = radiusMeters * Math.sin(angle);

    const dLat = (dy / earthRadius) * (180 / Math.PI);
    const dLng =
      (dx / (earthRadius * Math.cos(latRad))) * (180 / Math.PI);

    coords.push([lng + dLng, lat + dLat]);
  }

  return {
    type: 'Feature',
    properties: {},
    geometry: {
      type: 'Polygon',
      coordinates: [coords],
    },
  };
}

/**
 * Generates a slightly offset approximate point within ~40% of the radius
 * so the exact point is not trivially at the exact geometric center.
 */
export function generateApproxOffset(
  exactLat: number,
  exactLng: number,
  radiusMeters: number,
): { approxLat: number; approxLng: number } {
  const offsetDist = radiusMeters * (0.2 + Math.random() * 0.35);
  const angle = Math.random() * 2 * Math.PI;
  const earthRadius = 6378137;
  const latRad = (exactLat * Math.PI) / 180;

  const dLat = ((offsetDist * Math.sin(angle)) / earthRadius) * (180 / Math.PI);
  const dLng =
    ((offsetDist * Math.cos(angle)) / (earthRadius * Math.cos(latRad))) *
    (180 / Math.PI);

  return {
    approxLat: Number((exactLat + dLat).toFixed(6)),
    approxLng: Number((exactLng + dLng).toFixed(6)),
  };
}

export function formatEventDate(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function formatEventDateShort(isoString: string): string {
  const date = new Date(isoString);
  return new Intl.DateTimeFormat('uk-UA', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  }).format(date);
}

export function toLocalDateTimeInput(isoString: string): string {
  const date = new Date(isoString);
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function resolveMediaUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/')) {
    return url;
  }
  return `/${url}`;
}
