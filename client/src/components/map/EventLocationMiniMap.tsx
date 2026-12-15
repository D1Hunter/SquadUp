import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { getOptimizedMapOptions } from '../../constants/categories';
import type { EventItem } from '../../types';
import { createCircleGeoJSON } from '../../utils/geo';

interface EventLocationMiniMapProps {
  event: EventItem;
}

export function EventLocationMiniMap({ event }: EventLocationMiniMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!containerRef.current) return;

    const hasExact =
      event.hasExactLocationAccess &&
      event.exactLat !== undefined &&
      event.exactLng !== undefined;

    const centerLng = hasExact ? event.exactLng! : event.approxLng;
    const centerLat = hasExact ? event.exactLat! : event.approxLat;

    const map = new maplibregl.Map({
      container: containerRef.current,
      ...getOptimizedMapOptions(true),
      center: [centerLng, centerLat],
      zoom: hasExact ? 15 : 13.5,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      map.addSource('approx-zone', {
        type: 'geojson',
        data: createCircleGeoJSON(
          event.approxLat,
          event.approxLng,
          event.approxRadiusM,
        ),
      });

      map.addLayer({
        id: 'approx-zone-fill',
        type: 'fill',
        source: 'approx-zone',
        paint: {
          'fill-color': hasExact ? '#10b981' : '#6366f1',
          'fill-opacity': hasExact ? 0.1 : 0.22,
        },
      });

      map.addLayer({
        id: 'approx-zone-outline',
        type: 'line',
        source: 'approx-zone',
        paint: {
          'line-color': hasExact ? '#34d399' : '#818cf8',
          'line-width': 2,
          'line-dasharray': [3, 2],
        },
      });
    });

    const marker = new maplibregl.Marker({
      color: hasExact ? '#10b981' : '#6366f1',
    })
      .setLngLat([centerLng, centerLat])
      .addTo(map);

    return () => {
      marker.remove();
      map.remove();
    };
  }, [
    event.id,
    event.hasExactLocationAccess,
    event.exactLat,
    event.exactLng,
    event.approxLat,
    event.approxLng,
    event.approxRadiusM,
  ]);

  return (
    <div
      ref={containerRef}
      className="h-60 w-full overflow-hidden rounded-xl border border-slate-800"
    />
  );
}
