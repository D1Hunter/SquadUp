import { useEffect, useRef } from 'react';
import maplibregl from 'maplibre-gl';
import { LocateFixed } from 'lucide-react';
import { CATEGORY_MAP } from '../../constants/categories';
import { DEFAULT_MAP_CENTER, DEFAULT_MAP_ZOOM } from '../../constants/map';
import { getOptimizedMapOptions } from '../../utils/map';
import type { EventItem } from '../../types';
import { createCircleGeoJSON } from '../../utils/geo';

export interface MapBounds {
  minLat: number;
  maxLat: number;
  minLng: number;
  maxLng: number;
}

interface EventsMapProps {
  events: EventItem[];
  selectedEvent: EventItem | null;
  onSelectEvent: (event: EventItem | null) => void;
  onBoundsChange?: (bounds: MapBounds) => void;
}

const ZONE_SOURCE_ID = 'selected-event-approx-zone';
const ZONE_FILL_LAYER_ID = 'selected-event-approx-fill';
const ZONE_LINE_LAYER_ID = 'selected-event-approx-line';

export function EventsMap({
  events,
  selectedEvent,
  onSelectEvent,
  onBoundsChange,
}: EventsMapProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<maplibregl.Map | null>(null);
  const markersRef = useRef<
    Map<
      string,
      {
        marker: maplibregl.Marker;
        wrapper: HTMLDivElement;
        el: HTMLButtonElement;
        event: EventItem;
      }
    >
  >(new Map());
  const mapReadyRef = useRef(false);
  const onBoundsChangeRef = useRef(onBoundsChange);
  const onSelectEventRef = useRef(onSelectEvent);

  onBoundsChangeRef.current = onBoundsChange;
  onSelectEventRef.current = onSelectEvent;

  // Initialize MapLibre instance
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = new maplibregl.Map({
      container: containerRef.current,
      ...getOptimizedMapOptions(false),
      center: DEFAULT_MAP_CENTER,
      zoom: DEFAULT_MAP_ZOOM,
    });

    map.addControl(
      new maplibregl.AttributionControl({ compact: true }),
      'bottom-left',
    );
    map.addControl(new maplibregl.NavigationControl(), 'bottom-right');

    map.on('load', () => {
      mapReadyRef.current = true;

      map.addSource(ZONE_SOURCE_ID, {
        type: 'geojson',
        data: { type: 'FeatureCollection', features: [] },
      });

      map.addLayer({
        id: ZONE_FILL_LAYER_ID,
        type: 'fill',
        source: ZONE_SOURCE_ID,
        paint: {
          'fill-color': '#6366f1',
          'fill-opacity': 0.16,
        },
      });

      map.addLayer({
        id: ZONE_LINE_LAYER_ID,
        type: 'line',
        source: ZONE_SOURCE_ID,
        paint: {
          'line-color': '#818cf8',
          'line-width': 2.5,
          'line-dasharray': [3, 2],
        },
      });

      const b = map.getBounds();
      onBoundsChangeRef.current?.({
        minLat: b.getSouth(),
        maxLat: b.getNorth(),
        minLng: b.getWest(),
        maxLng: b.getEast(),
      });
    });

    let moveTimer: ReturnType<typeof setTimeout> | null = null;
    map.on('moveend', () => {
      if (moveTimer) clearTimeout(moveTimer);
      moveTimer = setTimeout(() => {
        const b = map.getBounds();
        onBoundsChangeRef.current?.({
          minLat: b.getSouth(),
          maxLat: b.getNorth(),
          minLng: b.getWest(),
          maxLng: b.getEast(),
        });
      }, 300);
    });

    map.on('click', () => {
      onSelectEventRef.current(null);
    });

    mapRef.current = map;

    return () => {
      if (moveTimer) clearTimeout(moveTimer);
      markersRef.current.forEach(({ marker }) => marker.remove());
      markersRef.current.clear();
      mapReadyRef.current = false;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Helper to style the inner marker button (never mutate transform on MapLibre's root wrapper)
  const applyMarkerStyle = (
    wrapper: HTMLDivElement,
    el: HTMLButtonElement,
    ev: EventItem,
    isSelected: boolean,
  ) => {
    const cat = CATEGORY_MAP[ev.category] ?? CATEGORY_MAP.other;
    const hasExact =
      ev.hasExactLocationAccess &&
      ev.exactLat !== undefined &&
      ev.exactLng !== undefined;

    el.style.backgroundColor = isSelected ? '#4f46e5' : '#0f172a';
    el.style.borderColor = isSelected
      ? '#c7d2fe'
      : hasExact
        ? '#10b981'
        : cat.color;
    el.style.color = '#f8fafc';
    el.style.transform = isSelected ? 'scale(1.12)' : '';
    wrapper.style.zIndex = isSelected ? '20' : '1';
  };

  // Sync event pins only when events list changes (diffing to avoid DOM churn)
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const nextIds = new Set(events.map((e) => e.id));

    // Remove markers no longer in events
    markersRef.current.forEach((entry, id) => {
      if (!nextIds.has(id)) {
        entry.marker.remove();
        markersRef.current.delete(id);
      }
    });

    // Add or update markers
    events.forEach((ev) => {
      const cat = CATEGORY_MAP[ev.category] ?? CATEGORY_MAP.other;
      const hasExact =
        ev.hasExactLocationAccess &&
        ev.exactLat !== undefined &&
        ev.exactLng !== undefined;

      const lat = hasExact ? ev.exactLat! : ev.approxLat;
      const lng = hasExact ? ev.exactLng! : ev.approxLng;

      const existing = markersRef.current.get(ev.id);
      if (existing) {
        existing.event = ev;
        existing.marker.setLngLat([lng, lat]);
        const countEl = existing.el.querySelector('[data-count]');
        if (countEl) {
          countEl.textContent = `${ev.approvedCount}/${ev.maxParticipants}`;
        }
        return;
      }

      const wrapper = document.createElement('div');

      const el = document.createElement('button');
      el.type = 'button';
      el.className =
        'group relative flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold shadow-lg transition-transform duration-150 hover:scale-105 cursor-pointer';
      el.title = ev.title;

      const emojiSpan = document.createElement('span');
      emojiSpan.textContent = cat.emoji;
      el.appendChild(emojiSpan);

      const countSpan = document.createElement('span');
      countSpan.dataset.count = 'true';
      countSpan.textContent = `${ev.approvedCount}/${ev.maxParticipants}`;
      el.appendChild(countSpan);

      if (ev.visibility === 'group') {
        const lockSpan = document.createElement('span');
        lockSpan.textContent = '🔒';
        lockSpan.style.fontSize = '10px';
        el.appendChild(lockSpan);
      }

      applyMarkerStyle(wrapper, el, ev, false);

      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const latest = markersRef.current.get(ev.id)?.event ?? ev;
        onSelectEventRef.current(latest);
      });

      wrapper.appendChild(el);

      const marker = new maplibregl.Marker({ element: wrapper, anchor: 'bottom' })
        .setLngLat([lng, lat])
        .addTo(map);

      markersRef.current.set(ev.id, { marker, wrapper, el, event: ev });
    });
  }, [events]);

  // Update only marker highlight styles when selectedEvent changes
  useEffect(() => {
    markersRef.current.forEach(({ wrapper, el, event }, id) => {
      applyMarkerStyle(wrapper, el, event, selectedEvent?.id === id);
    });
  }, [selectedEvent, events]);

  // Render approximate zone circle & fly to selected event
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    const updateZone = () => {
      const source = map.getSource(ZONE_SOURCE_ID) as
        | maplibregl.GeoJSONSource
        | undefined;
      if (!source) return;

      if (!selectedEvent) {
        source.setData({ type: 'FeatureCollection', features: [] });
        return;
      }

      const hasExact =
        selectedEvent.hasExactLocationAccess &&
        selectedEvent.exactLat !== undefined &&
        selectedEvent.exactLng !== undefined;

      if (hasExact) {
        // Show subtle emerald zone + exact target indicator
        source.setData({
          type: 'FeatureCollection',
          features: [
            createCircleGeoJSON(
              selectedEvent.approxLat,
              selectedEvent.approxLng,
              selectedEvent.approxRadiusM,
            ),
          ],
        });
        map.setPaintProperty(ZONE_FILL_LAYER_ID, 'fill-color', '#10b981');
        map.setPaintProperty(ZONE_FILL_LAYER_ID, 'fill-opacity', 0.1);
        map.setPaintProperty(ZONE_LINE_LAYER_ID, 'line-color', '#34d399');

        map.flyTo({
          center: [selectedEvent.exactLng!, selectedEvent.exactLat!],
          zoom: Math.max(map.getZoom(), 14),
          duration: 600,
        });
      } else {
        // Show prominent approximate privacy zone
        source.setData({
          type: 'FeatureCollection',
          features: [
            createCircleGeoJSON(
              selectedEvent.approxLat,
              selectedEvent.approxLng,
              selectedEvent.approxRadiusM,
            ),
          ],
        });
        map.setPaintProperty(ZONE_FILL_LAYER_ID, 'fill-color', '#6366f1');
        map.setPaintProperty(ZONE_FILL_LAYER_ID, 'fill-opacity', 0.2);
        map.setPaintProperty(ZONE_LINE_LAYER_ID, 'line-color', '#818cf8');

        map.flyTo({
          center: [selectedEvent.approxLng, selectedEvent.approxLat],
          zoom: Math.max(map.getZoom(), 13.2),
          duration: 600,
        });
      }
    };

    if (mapReadyRef.current) {
      updateZone();
    } else {
      map.once('load', updateZone);
    }
  }, [selectedEvent]);

  const handleLocateMe = () => {
    if (!navigator.geolocation || !mapRef.current) return;
    navigator.geolocation.getCurrentPosition(
      (pos) => {
        mapRef.current?.flyTo({
          center: [pos.coords.longitude, pos.coords.latitude],
          zoom: 13,
          duration: 800,
        });
      },
      () => {
        // Geolocation permission denied or unavailable
      },
      { enableHighAccuracy: true, timeout: 6000 },
    );
  };

  return (
    <div className="relative h-full w-full">
      <div ref={containerRef} className="h-full w-full" />

      <button
        type="button"
        onClick={handleLocateMe}
        title="Моє місцезнаходження"
        className="absolute bottom-28 right-2.5 z-10 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-700 bg-slate-900/90 text-slate-200 shadow-lg backdrop-blur transition hover:bg-slate-800 hover:text-white"
      >
        <LocateFixed className="h-4 w-4" />
      </button>
    </div>
  );
}
