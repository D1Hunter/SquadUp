import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Calendar,
  Loader2,
  Lock,
  MapPin,
  Plus,
  Users,
} from 'lucide-react';
import { eventsApi } from '../api/events';
import { CATEGORY_MAP } from '../constants/categories';
import type { EventItem, MyEventsResponse, ParticipantStatus } from '../types';
import { formatEventDateShort } from '../utils/geo';

const STATUS_BADGE: Record<
  ParticipantStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'На розгляді',
    className: 'bg-amber-500/15 text-amber-300 border-amber-500/30',
  },
  approved: {
    label: 'Підтверджено',
    className: 'bg-emerald-500/15 text-emerald-300 border-emerald-500/30',
  },
  rejected: {
    label: 'Відхилено',
    className: 'bg-rose-500/15 text-rose-300 border-rose-500/30',
  },
  cancelled: {
    label: 'Скасовано',
    className: 'bg-slate-700/40 text-slate-400 border-slate-700',
  },
};

function EventCard({ ev }: { ev: EventItem }) {
  const cat = CATEGORY_MAP[ev.category] ?? CATEGORY_MAP.other;
  const statusInfo = ev.myStatus ? STATUS_BADGE[ev.myStatus] : null;

  return (
    <Link
      to={`/events/${ev.id}`}
      className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-indigo-500/50 hover:bg-slate-900"
    >
      <div>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span
            className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${cat.badgeClass}`}
          >
            {cat.emoji} {cat.label}
          </span>

          <div className="flex items-center gap-1.5">
            {ev.visibility === 'group' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-[11px] text-amber-300">
                <Lock className="h-3 w-3" />
                {ev.group?.name ?? 'Група'}
              </span>
            )}
            {statusInfo && (
              <span
                className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${statusInfo.className}`}
              >
                {statusInfo.label}
              </span>
            )}
          </div>
        </div>

        <h3 className="mt-3 line-clamp-2 text-base font-bold text-white group-hover:text-indigo-300">
          {ev.title}
        </h3>
      </div>

      <div className="mt-4 space-y-1.5 border-t border-slate-800/80 pt-3 text-xs text-slate-400">
        <div className="flex items-center gap-2">
          <Calendar className="h-3.5 w-3.5 text-indigo-400" />
          <span>{formatEventDateShort(ev.startsAt)}</span>
        </div>
        <div className="flex items-center justify-between">
          <span className="inline-flex items-center gap-1.5 truncate">
            <MapPin className="h-3.5 w-3.5 text-indigo-400" />
            {ev.city}
            {ev.district ? `, ${ev.district}` : ''}
          </span>
          <span className="inline-flex shrink-0 items-center gap-1 font-medium text-slate-200">
            <Users className="h-3.5 w-3.5 text-indigo-400" />
            {ev.approvedCount}/{ev.maxParticipants}
          </span>
        </div>
      </div>
    </Link>
  );
}

export function MyEventsPage() {
  const [data, setData] = useState<MyEventsResponse | null>(null);
  const [tab, setTab] = useState<'organized' | 'participating'>('organized');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    eventsApi
      .getMyEvents()
      .then(setData)
      .catch(() => setError('Не вдалося завантажити ваші івенти.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  const list =
    tab === 'organized' ? data?.organized ?? [] : data?.participating ?? [];

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Мої івенти</h1>
          <p className="mt-1 text-sm text-slate-400">
            Керуйте створеними подіями та відстежуйте статус своїх заявок
          </p>
        </div>

        <Link
          to="/events/new"
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Створити івент
        </Link>
      </div>

      {error && (
        <div className="mt-5 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-300">
          <AlertCircle className="h-4 w-4" />
          <span>{error}</span>
        </div>
      )}

      <div className="mt-6 flex gap-2 border-b border-slate-800">
        <button
          type="button"
          onClick={() => setTab('organized')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'organized'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Організовані мною ({data?.organized.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setTab('participating')}
          className={`border-b-2 px-4 py-2.5 text-sm font-semibold transition ${
            tab === 'participating'
              ? 'border-indigo-500 text-white'
              : 'border-transparent text-slate-400 hover:text-slate-200'
          }`}
        >
          Моя участь та заявки ({data?.participating.length ?? 0})
        </button>
      </div>

      {list.length === 0 ? (
        <div className="mt-8 rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-10 text-center">
          <p className="text-sm text-slate-400">
            {tab === 'organized'
              ? 'Ви ще не створили жодного івенту.'
              : 'Ви ще не подавали заявок на участь в івентах.'}
          </p>
          <Link
            to={tab === 'organized' ? '/events/new' : '/'}
            className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white hover:bg-indigo-500"
          >
            {tab === 'organized' ? 'Створити перший івент' : 'Знайти івенти на карті'}
          </Link>
        </div>
      ) : (
        <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {list.map((ev) => (
            <EventCard key={ev.id} ev={ev} />
          ))}
        </div>
      )}
    </div>
  );
}
