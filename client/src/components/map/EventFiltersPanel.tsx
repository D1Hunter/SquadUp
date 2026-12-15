import { Filter, RotateCcw, Search, SlidersHorizontal, X } from 'lucide-react';
import { EVENT_CATEGORIES } from '../../constants/categories';
import type { EventCategory } from '../../types';

export interface EventFiltersState {
  search: string;
  category: EventCategory | '';
  visibility: 'all' | 'public' | 'groups';
  datePreset: 'any' | 'today' | 'week';
  onlyWithSpots: boolean;
}

export const INITIAL_FILTERS: EventFiltersState = {
  search: '',
  category: '',
  visibility: 'all',
  datePreset: 'any',
  onlyWithSpots: false,
};

interface EventFiltersPanelProps {
  filters: EventFiltersState;
  onChange: (next: EventFiltersState) => void;
  isAuthenticated: boolean;
  totalCount: number;
  isOpen: boolean;
  onToggleOpen: () => void;
}

export function EventFiltersPanel({
  filters,
  onChange,
  isAuthenticated,
  totalCount,
  isOpen,
  onToggleOpen,
}: EventFiltersPanelProps) {
  const hasActiveFilters =
    filters.search.trim() !== '' ||
    filters.category !== '' ||
    filters.visibility !== 'all' ||
    filters.datePreset !== 'any' ||
    filters.onlyWithSpots;

  const update = <K extends keyof EventFiltersState>(
    key: K,
    value: EventFiltersState[K],
  ) => {
    onChange({ ...filters, [key]: value });
  };

  return (
    <div className="pointer-events-none absolute left-3 right-3 top-3 z-20 flex flex-col gap-2 sm:left-4 sm:right-auto sm:w-96">
      {/* Compact top search + filter toggle bar */}
      <div className="pointer-events-auto flex items-center gap-2 rounded-2xl border border-slate-700/80 bg-slate-950/90 p-2 shadow-xl backdrop-blur-md">
        <div className="relative flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={filters.search}
            onChange={(e) => update('search', e.target.value)}
            placeholder="Пошук івентів, міста…"
            className="w-full rounded-xl bg-slate-900/90 py-2 pl-9 pr-3 text-sm text-white placeholder-slate-500 outline-none ring-1 ring-slate-800 transition focus:ring-indigo-500"
          />
        </div>

        <button
          type="button"
          onClick={onToggleOpen}
          className={`relative inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-sm font-medium transition ${
            isOpen || hasActiveFilters
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 text-slate-300 ring-1 ring-slate-800 hover:bg-slate-800 hover:text-white'
          }`}
        >
          {isOpen ? (
            <X className="h-4 w-4" />
          ) : (
            <SlidersHorizontal className="h-4 w-4" />
          )}
          <span className="hidden sm:inline">Фільтри</span>
          {hasActiveFilters && !isOpen && (
            <span className="h-2 w-2 rounded-full bg-amber-400" />
          )}
        </button>
      </div>

      {/* Expandable filters drawer */}
      {isOpen && (
        <div className="pointer-events-auto max-h-[calc(100vh-11rem)] space-y-4 overflow-y-auto rounded-2xl border border-slate-700/80 bg-slate-950/95 p-4 shadow-2xl backdrop-blur-md">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-white">
              <Filter className="h-4 w-4 text-indigo-400" />
              <span>Фільтри</span>
              <span className="rounded-full bg-slate-800 px-2 py-0.5 text-xs font-normal text-slate-400">
                Знайдено: {totalCount}
              </span>
            </div>
            {hasActiveFilters && (
              <button
                type="button"
                onClick={() => onChange(INITIAL_FILTERS)}
                className="inline-flex items-center gap-1 text-xs font-medium text-indigo-400 hover:text-indigo-300"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Скинути
              </button>
            )}
          </div>

          {/* Visibility */}
          {isAuthenticated && (
            <div>
              <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
                Видимість
              </p>
              <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-900 p-1">
                {(
                  [
                    { value: 'all', label: 'Усі' },
                    { value: 'public', label: 'Публічні' },
                    { value: 'groups', label: 'Мої групи' },
                  ] as const
                ).map((opt) => (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => update('visibility', opt.value)}
                    className={`rounded-lg py-1.5 text-xs font-medium transition ${
                      filters.visibility === opt.value
                        ? 'bg-indigo-600 text-white shadow'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Date preset */}
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
              Коли
            </p>
            <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-slate-900 p-1">
              {(
                [
                  { value: 'any', label: 'Будь-коли' },
                  { value: 'today', label: 'Сьогодні' },
                  { value: 'week', label: '7 днів' },
                ] as const
              ).map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => update('datePreset', opt.value)}
                  className={`rounded-lg py-1.5 text-xs font-medium transition ${
                    filters.datePreset === opt.value
                      ? 'bg-indigo-600 text-white shadow'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Categories */}
          <div>
            <p className="mb-2 text-xs font-medium uppercase tracking-wider text-slate-400">
              Категорія
            </p>
            <div className="flex flex-wrap gap-1.5">
              <button
                type="button"
                onClick={() => update('category', '')}
                className={`rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                  filters.category === ''
                    ? 'border-indigo-400 bg-indigo-600 text-white'
                    : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                }`}
              >
                Усі
              </button>
              {EVENT_CATEGORIES.map((cat) => (
                <button
                  key={cat.value}
                  type="button"
                  onClick={() =>
                    update(
                      'category',
                      filters.category === cat.value ? '' : cat.value,
                    )
                  }
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-medium transition ${
                    filters.category === cat.value
                      ? 'border-indigo-400 bg-indigo-600 text-white'
                      : 'border-slate-800 bg-slate-900 text-slate-300 hover:border-slate-700'
                  }`}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </button>
              ))}
            </div>
          </div>

          {/* Only with spots */}
          <label className="flex cursor-pointer items-center justify-between rounded-xl border border-slate-800 bg-slate-900/70 px-3 py-2.5">
            <span className="text-sm text-slate-200">Тільки з вільними місцями</span>
            <input
              type="checkbox"
              checked={filters.onlyWithSpots}
              onChange={(e) => update('onlyWithSpots', e.target.checked)}
              className="h-4 w-4 rounded border-slate-600 bg-slate-950 text-indigo-500 focus:ring-indigo-500"
            />
          </label>
        </div>
      )}
    </div>
  );
}
