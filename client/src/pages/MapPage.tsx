import { useCallback, useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  List,
  Loader2,
  Map as MapIcon,
  MapPin,
  Plus,
  Users,
} from 'lucide-react';
import { eventsApi } from '../api/events';
import { CATEGORY_MAP } from '../constants/categories';
import { useAuth } from '../context/AuthContext';
import type { EventItem, QueryEventsParams } from '../types';
import {
  EventFiltersPanel,
  INITIAL_FILTERS,
  type EventFiltersState,
} from '../components/map/EventFiltersPanel';
import { EventsMap, type MapBounds } from '../components/map/EventsMap';
import { EventPreviewCard } from '../components/map/EventPreviewCard';
import { formatEventDateShort } from '../utils/geo';

export function MapPage() {
  const { isAuthenticated } = useAuth();
  const [events, setEvents] = useState<EventItem[]>([]);
  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [filters, setFilters] = useState<EventFiltersState>(INITIAL_FILTERS);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [bounds, setBounds] = useState<MapBounds | null>(null);
  const [useMapBounds, setUseMapBounds] = useState(false);
  const [showList, setShowList] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const queryParams = useMemo<QueryEventsParams>(() => {
    const params: QueryEventsParams = {
      limit: 150,
    };

    if (useMapBounds && bounds) {
      params.minLat = bounds.minLat;
      params.maxLat = bounds.maxLat;
      params.minLng = bounds.minLng;
      params.maxLng = bounds.maxLng;
    }

    if (filters.search.trim()) params.search = filters.search.trim();
    if (filters.category) params.category = filters.category;
    if (isAuthenticated && filters.visibility !== 'all') {
      params.visibility = filters.visibility;
    }
    if (filters.onlyWithSpots) params.onlyWithSpots = true;

    if (filters.datePreset === 'today') {
      const start = new Date();
      start.setHours(0, 0, 0, 0);
      const end = new Date();
      end.setHours(23, 59, 59, 999);
      params.dateFrom = start.toISOString();
      params.dateTo = end.toISOString();
    } else if (filters.datePreset === 'week') {
      const start = new Date();
      const end = new Date();
      end.setDate(end.getDate() + 7);
      params.dateFrom = start.toISOString();
      params.dateTo = end.toISOString();
    }

    return params;
  }, [filters, bounds, useMapBounds, isAuthenticated]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError(null);

    const timer = setTimeout(() => {
      eventsApi
        .findEvents(queryParams, controller.signal)
        .then((data) => {
          setEvents(data);
          setSelectedEvent((prev) =>
            prev ? data.find((e) => e.id === prev.id) ?? null : null,
          );
        })
        .catch((err) => {
          if (err instanceof DOMException && err.name === 'AbortError') return;
          setError('Не вдалося завантажити івенти. Перевірте, чи запущений сервер.');
        })
        .finally(() => {
          if (!controller.signal.aborted) setLoading(false);
        });
    }, 200);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [queryParams]);

  const handleBoundsChange = useCallback((nextBounds: MapBounds) => {
    setBounds(nextBounds);
  }, []);

  return (
    <div className="relative h-[calc(100vh-4rem)] w-full overflow-hidden bg-slate-950">
      {/* Interactive Map */}
      <EventsMap
        events={events}
        selectedEvent={selectedEvent}
        onSelectEvent={setSelectedEvent}
        onBoundsChange={handleBoundsChange}
      />

      {/* Search & Filters */}
      <EventFiltersPanel
        filters={filters}
        onChange={setFilters}
        isAuthenticated={isAuthenticated}
        totalCount={events.length}
        isOpen={filtersOpen}
        onToggleOpen={() => setFiltersOpen((o) => !o)}
      />

      {/* Top-right controls: map bounds toggle + list drawer toggle */}
      <div className="absolute right-3 top-3 z-20 hidden items-center gap-2 sm:right-4 sm:flex">
        <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-700/80 bg-slate-950/90 px-3 py-2 text-xs font-medium text-slate-200 shadow-lg backdrop-blur-md">
          <input
            type="checkbox"
            checked={useMapBounds}
            onChange={(e) => setUseMapBounds(e.target.checked)}
            className="h-3.5 w-3.5 rounded border-slate-600 bg-slate-900 text-indigo-500"
          />
          Тільки в області карти
        </label>

        <button
          type="button"
          onClick={() => setShowList((v) => !v)}
          className={`inline-flex items-center gap-1.5 rounded-xl border px-3 py-2 text-xs font-semibold shadow-lg backdrop-blur-md transition ${
            showList
              ? 'border-indigo-500 bg-indigo-600 text-white'
              : 'border-slate-700/80 bg-slate-950/90 text-slate-200 hover:bg-slate-900'
          }`}
        >
          {showList ? <MapIcon className="h-4 w-4" /> : <List className="h-4 w-4" />}
          Список ({events.length})
        </button>
      </div>

      {/* Loading indicator */}
      {loading && (
        <div className="pointer-events-none absolute left-1/2 top-20 z-20 -translate-x-1/2 rounded-full border border-slate-700 bg-slate-950/90 px-3.5 py-1.5 text-xs text-slate-300 shadow-lg backdrop-blur sm:top-4">
          <span className="inline-flex items-center gap-2">
            <Loader2 className="h-3.5 w-3.5 animate-spin text-indigo-400" />
            Оновлення івентів…
          </span>
        </div>
      )}

      {/* Error banner */}
      {error && (
        <div className="absolute left-1/2 top-20 z-20 flex -translate-x-1/2 items-center gap-2 rounded-xl border border-rose-500/40 bg-slate-950/95 px-4 py-2.5 text-xs text-rose-300 shadow-xl">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Empty state hint */}
      {!loading && !error && events.length === 0 && !selectedEvent && (
        <div className="pointer-events-auto absolute bottom-6 left-1/2 z-10 w-[90%] max-w-sm -translate-x-1/2 rounded-2xl border border-slate-800 bg-slate-950/90 p-4 text-center shadow-xl backdrop-blur-md">
          <p className="text-sm font-medium text-slate-200">
            Івентів за цими фільтрами поки немає
          </p>
          <p className="mt-1 text-xs text-slate-400">
            Спробуйте змінити фільтри або створіть власну зустріч.
          </p>
          {isAuthenticated && (
            <Link
              to="/events/new"
              className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
            >
              <Plus className="h-3.5 w-3.5" />
              Створити івент
            </Link>
          )}
        </div>
      )}

      {/* Selected Event Preview Card */}
      {selectedEvent && (
        <EventPreviewCard
          event={selectedEvent}
          onClose={() => setSelectedEvent(null)}
        />
      )}

      {/* Side Event List Drawer */}
      {showList && (
        <aside className="absolute bottom-4 right-4 top-16 z-20 hidden w-80 flex-col overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950/95 shadow-2xl backdrop-blur-md sm:flex">
          <div className="border-b border-slate-800 px-4 py-3">
            <h2 className="text-sm font-semibold text-white">
              Івенти ({events.length})
            </h2>
          </div>
          <div className="flex-1 divide-y divide-slate-800/80 overflow-y-auto">
            {events.map((ev) => {
              const cat = CATEGORY_MAP[ev.category] ?? CATEGORY_MAP.other;
              const isSelected = selectedEvent?.id === ev.id;
              return (
                <button
                  key={ev.id}
                  type="button"
                  onClick={() => setSelectedEvent(ev)}
                  className={`w-full p-3.5 text-left transition hover:bg-slate-900 ${
                    isSelected ? 'bg-indigo-500/10' : ''
                  }`}
                >
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="font-medium text-slate-300">
                      {cat.emoji} {cat.label}
                    </span>
                    <span className="inline-flex items-center gap-1 text-slate-400">
                      <Users className="h-3 w-3" />
                      {ev.approvedCount}/{ev.maxParticipants}
                    </span>
                  </div>
                  <p className="mt-1 line-clamp-1 text-sm font-semibold text-white">
                    {ev.title}
                  </p>
                  <div className="mt-1.5 flex items-center justify-between text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1 truncate">
                      <MapPin className="h-3 w-3 shrink-0" />
                      {ev.city}
                    </span>
                    <span className="inline-flex shrink-0 items-center gap-1">
                      <Calendar className="h-3 w-3" />
                      {formatEventDateShort(ev.startsAt)}
                    </span>
                  </div>
                </button>
              );
            })}
          </div>
        </aside>
      )}
    </div>
  );
}
