import { Link } from 'react-router-dom';
import {
  ArrowRight,
  Calendar,
  Lock,
  MapPin,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { CATEGORY_MAP } from '../../constants/categories';
import type { EventItem } from '../../types';
import { formatEventDateShort, resolveMediaUrl } from '../../utils/geo';
import { UserAvatar } from '../common/UserAvatar';

interface EventPreviewCardProps {
  event: EventItem;
  onClose: () => void;
}

export function EventPreviewCard({ event, onClose }: EventPreviewCardProps) {
  const cat = CATEGORY_MAP[event.category] ?? CATEGORY_MAP.other;
  const cover = resolveMediaUrl(event.coverUrl);
  const spotsLeft = Math.max(0, event.maxParticipants - event.approvedCount);

  return (
    <div className="pointer-events-auto absolute bottom-4 left-3 right-3 z-20 mx-auto max-w-md overflow-hidden rounded-2xl border border-slate-700/80 bg-slate-950/95 shadow-2xl shadow-black/60 backdrop-blur-md sm:left-4 sm:right-auto sm:mx-0 sm:w-96">
      {cover && (
        <div className="relative h-32 w-full overflow-hidden bg-slate-900">
          <img
            src={cover}
            alt={event.title}
            className="h-full w-full object-cover"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрити"
            className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full bg-slate-950/80 text-slate-200 hover:bg-slate-900 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="p-4">
        <div className="flex items-start justify-between gap-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${cat.badgeClass}`}
            >
              <span>{cat.emoji}</span>
              <span>{cat.label}</span>
            </span>

            {event.visibility === 'group' && (
              <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2 py-0.5 text-xs font-medium text-amber-300">
                <Lock className="h-3 w-3" />
                {event.group?.name ?? 'Груповий'}
              </span>
            )}

            {event.hasExactLocationAccess && (
              <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-xs font-medium text-emerald-300">
                <ShieldCheck className="h-3 w-3" />
                Точна точка
              </span>
            )}
          </div>

          {!cover && (
            <button
              type="button"
              onClick={onClose}
              aria-label="Закрити"
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-800 hover:text-white"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <h3 className="mt-2 line-clamp-2 text-base font-bold text-white">
          {event.title}
        </h3>

        <div className="mt-2.5 space-y-1.5 text-xs text-slate-300">
          <div className="flex items-center gap-2">
            <Calendar className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
            <span>{formatEventDateShort(event.startsAt)}</span>
          </div>

          <div className="flex items-center gap-2">
            <MapPin className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
            <span className="truncate">
              {event.hasExactLocationAccess && event.exactAddress
                ? event.exactAddress
                : `${event.city}${event.district ? `, ${event.district}` : ''} (зона ~${event.approxRadiusM} м)`}
            </span>
          </div>

          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <Users className="h-3.5 w-3.5 shrink-0 text-indigo-400" />
              <span>
                <strong className="text-white">
                  {event.approvedCount} / {event.maxParticipants}
                </strong>{' '}
                учасників
              </span>
            </div>
            <span
              className={`text-xs font-medium ${
                spotsLeft > 0 ? 'text-emerald-400' : 'text-rose-400'
              }`}
            >
              {spotsLeft > 0 ? `Вільно: ${spotsLeft}` : 'Місць немає'}
            </span>
          </div>
        </div>

        <div className="mt-4 flex items-center justify-between gap-3 border-t border-slate-800/80 pt-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-400">
            <UserAvatar
              avatarUrl={event.organizer.avatarUrl}
              username={event.organizer.username}
              size="xs"
            />
            <span className="font-medium text-slate-200">
              @{event.organizer.username}
            </span>
          </div>

          <Link
            to={`/events/${event.id}`}
            className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500"
          >
            Детальніше
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </div>
    </div>
  );
}
