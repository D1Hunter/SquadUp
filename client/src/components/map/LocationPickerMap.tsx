import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { LocateFixed } from 'lucide-react';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '../../constants/map';
import { getOptimizedMapOptions } from '../../utils/map';
import { createCircleGeoJSON, generateApproxOffset } from '../../utils/geo';

interface LocationPickerMapProps {
  exactLat: number | null;
  exactLng: number | null;
  approxLat: number | null;
  approxLng: number | null;
  approxRadiusM: number;
  onLocationChange: (coords: {
    exactLat: number;
    exactLng: number;
    approxLat: number;
    approxLng: number;
  }) => void;
}

const ZONE_SOURCE_ID = 'picker-approx-zone';

export function LocationPickerMap({
  exactLat,
  exactLng,
  approxLat,
  approxLng,
  approxRadiusM,
  onLocationChange,
}: LocationPickerMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const exactMarkerRef = useRef<maplibregl.Marker | null>(null);
  const approxMarkerRef = useRef<maplibregl.Marker | null>(null);
  const mapReadyRef = useRef(false);

  const latestPropsRef = useRef({
    exactLat,
    exactLng,
    approxLat,
    approxLng,
    approxRadiusM,
    onLocationChange,
  });
  latestPropsRef.current = {
    exactLat,
    exactLng,
    approxLat,
    approxLng,
    approxRadiusM,
    onLocationChange,
  };

  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const initialCenter: [number, number] =
      exactLng !== null && exactLat !== null
        ? [exactLng, exactLat]
        : DEFAULT_MAP_CENTER;

    const map = new maplibregl.Map({
      container: containerRef.current,
      ...getOptimizedMapOptions(false),
      center: initialCenter,
      zoom: exactLat !== null ? 14 : DEFAULT_MAP_ZOOM,
    });

    map.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');

    map.on('load', () => {
      mapReadyRef.current = true;
      map.addSource(ZONE_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });
      map.addLayer({
        id: 'picker-approx-fill',
        type: 'fill',
        source: ZONE_SOURCE_ID,
        paint: {
          'fill-color': '#6366f1',
          'fill-opacity': 0.18,
        },
      });
      map.addLayer({
        id: 'picker-approx-line',
        type: 'line',
        source: ZONE_SOURCE_ID,
        paint: {
          'line-color': '#818cf8',
          'line-width': 2,
          'line-dasharray': [3, 2],
        },
      });

      const cur = latestPropsRef.current;
      if (cur.approxLat !== null && cur.approxLng !== null) {
        const src = map.getSource(ZONE_SOURCE_ID) as
          | maplibregl.GeoJSONSource
          | undefined;
        src?.setData({
          type: 'FeatureCollection',
          features: [
            createCircleGeoJSON(cur.approxLat, cur.approxLng, cur.approxRadiusM),
          ],
        });
      }
    });

    map.on('click', (e) => {
      const nextExactLat = Number(e.lngLat.lat.toFixed(6));
      const nextExactLng = Number(e.lngLat.lng.toFixed(6));
      const { approxLat: aLat, approxLng: aLng } = generateApproxOffset(
        nextExactLat,
        nextExactLng,
        latestPropsRef.current.approxRadiusM,
      );
      latestPropsRef.current.onLocationChange({
        exactLat: nextExactLat,
        exactLng: nextExactLng,
        approxLat: aLat,
        approxLng: aLng,
      });
    });

    mapRef.current = map;

    return () => {
      exactMarkerRef.current?.remove();
      approxMarkerRef.current?.remove();
      mapReadyRef.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Sync markers and approximate circle when props change
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (exactLat !== null && exactLng !== null) {
      if (!exactMarkerRef.current) {
        const marker = new maplibregl.Marker({
          color: '#10b981',
          draggable: true,
        })
          .setLngLat([exactLng, exactLat])
          .addTo(map);

        marker.on('dragend', () => {
          const pos = marker.getLngLat();
          const cur = latestPropsRef.current;
          const nextExactLat = Number(pos.lat.toFixed(6));
          const nextExactLng = Number(pos.lng.toFixed(6));
          cur.onLocationChange({
            exactLat: nextExactLat,
            exactLng: nextExactLng,
            approxLat: cur.approxLat ?? nextExactLat,
            approxLng: cur.approxLng ?? nextExactLng,
          });
        });

        exactMarkerRef.current = marker;
      } else {
        exactMarkerRef.current.setLngLat([exactLng, exactLat]);
      }
    }

    if (approxLat !== null && approxLng !== null) {
      if (!approxMarkerRef.current) {
        const dot = document.createElement('div');
        dot.className =
          'h-4 w-4 rounded-full border-2 border-white bg-indigo-500 shadow-lg cursor-grab';
        dot.title = 'Центр публічної приблизної зони (можна перетягувати)';

        const marker = new maplibregl.Marker({
          element: dot,
          draggable: true,
        })
          .setLngLat([approxLng, approxLat])
          .addTo(map);

        marker.on('dragend', () => {
          const pos = marker.getLngLat();
          const cur = latestPropsRef.current;
          if (cur.exactLat === null || cur.exactLng === null) return;
          cur.onLocationChange({
            exactLat: cur.exactLat,
            exactLng: cur.exactLng,
            approxLat: Number(pos.lat.toFixed(6)),
            approxLng: Number(pos.lng.toFixed(6)),
          });
        });

        approxMarkerRef.current = marker;
      } else {
        approxMarkerRef.current.setLngLat([approxLng, approxLat]);
      }

      if (mapReadyRef.current) {
        const src = map.getSource(ZONE_SOURCE_ID) as
          | maplibregl.GeoJSONSource
          | undefined;
        src?.setData({
          type: 'FeatureCollection',
          features: [createCircleGeoJSON(approxLat, approxLng, approxRadiusM)],
        });
      }
    }
  }, [exactLat, exactLng, approxLat, approxLng, approxRadiusM]);

  const handleLocateMe = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.flyTo({
          center: [pos.coords.longitude, pos.coords.latitude],
          zoom: 14,
          duration: 700,
        });
      },
      () => {},
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  return (
    <div className="relative h-80 w-full overflow-hidden rounded-xl border border-slate-700">
      <div ref={containerRef} className="h-full w-full" />
      <button
        type="button"
        onClick={handleLocateMe}
        title="Моє місцезнаходження"
        className="absolute bottom-3 right-3 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-slate-200 shadow-lg hover:bg-slate-800 hover:text-white"
      >
        <LocateFixed className="h-4 w-4" />
      </button>
    </div>
  );
}
