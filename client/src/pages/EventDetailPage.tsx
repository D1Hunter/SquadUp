import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  ExternalLink,
  Loader2,
  Lock,
  MapPin,
  MessageSquare,
  Send,
  ShieldAlert,
  ShieldCheck,
  Trash2,
  Users,
  X,
  XCircle,
} from 'lucide-react';
import { eventsApi } from '../api/events';
import { ApiError } from '../api/client';
import { CATEGORY_MAP } from '../constants/categories';
import { useAuth } from '../context/AuthContext';
import type { EventItem, EventParticipant } from '../types';
import { EventLocationMiniMap } from '../components/map/EventLocationMiniMap';
import { UserAvatar } from '../components/common/UserAvatar';
import { formatEventDate, resolveMediaUrl } from '../utils/geo';

function renderContactLink(contact: string) {
  const trimmed = contact.trim();
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return (
      <a
        href={trimmed}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-medium text-emerald-300 underline decoration-emerald-500/40 underline-offset-4 hover:text-emerald-200"
      >
        {trimmed}
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    );
  }
  if (trimmed.startsWith('@')) {
    return (
      <a
        href={`https://t.me/${trimmed.slice(1)}`}
        target="_blank"
        rel="noopener noreferrer"
        className="inline-flex items-center gap-1 font-medium text-emerald-300 underline decoration-emerald-500/40 underline-offset-4 hover:text-emerald-200"
      >
        {trimmed}
        <ExternalLink className="h-3.5 w-3.5" />
      </a>
    );
  }
  return <span className="font-medium text-emerald-200">{trimmed}</span>;
}

export function EventDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { isAuthenticated } = useAuth();
  const navigate = useNavigate();

  const [event, setEvent] = useState<EventItem | null>(null);
  const [participants, setParticipants] = useState<EventParticipant[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [joinMessage, setJoinMessage] = useState('');
  const [actionLoading, setActionLoading] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [reviewingUserId, setReviewingUserId] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const loadData = useCallback(async () => {
    if (!id) return;
    setLoading(true);
    setError(null);
    try {
      const [ev, parts] = await Promise.all([
        eventsApi.getEventById(id),
        eventsApi.getParticipants(id),
      ]);
      setEvent(ev);
      setParticipants(parts);
    } catch (err) {
      if (err instanceof ApiError) {
        setError(err.message);
      } else {
        setError('Не вдалося завантажити дані івенту.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleApply = async () => {
    if (!id) return;
    setActionError(null);
    setActionLoading(true);
    try {
      await eventsApi.applyToEvent(id, joinMessage.trim() || undefined);
      setJoinMessage('');
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Не вдалося подати заявку.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleCancelParticipation = async () => {
    if (!id) return;
    setActionError(null);
    setActionLoading(true);
    try {
      await eventsApi.cancelParticipation(id);
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Не вдалося скасувати заявку.',
      );
    } finally {
      setActionLoading(false);
    }
  };

  const handleReview = async (
    participantUserId: string,
    status: 'approved' | 'rejected',
  ) => {
    if (!id) return;
    setActionError(null);
    setReviewingUserId(participantUserId);
    try {
      await eventsApi.reviewParticipant(id, participantUserId, status);
      await loadData();
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Не вдалося оновити статус заявки.',
      );
    } finally {
      setReviewingUserId(null);
    }
  };

  const handleDelete = async () => {
    if (!id) return;
    setActionLoading(true);
    setActionError(null);
    try {
      await eventsApi.deleteEvent(id);
      navigate('/', { replace: true });
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Не вдалося видалити івент.',
      );
      setActionLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  if (error || !event) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-12">
        <div className="rounded-2xl border border-rose-500/30 bg-slate-900/80 p-6 text-center">
          <AlertCircle className="mx-auto h-9 w-9 text-rose-400" />
          <h2 className="mt-3 text-lg font-semibold text-white">
            Івент недоступний
          </h2>
          <p className="mt-1 text-sm text-rose-200">{error ?? 'Івент не знайдено.'}</p>
          <Link
            to="/"
            className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
          >
            <ArrowLeft className="h-4 w-4" />
            На карту івентів
          </Link>
        </div>
      </div>
    );
  }

  const cat = CATEGORY_MAP[event.category] ?? CATEGORY_MAP.other;
  const cover = resolveMediaUrl(event.coverUrl);
  const spotsLeft = Math.max(0, event.maxParticipants - event.approvedCount);
  const fillPercent = Math.min(
    100,
    Math.round((event.approvedCount / Math.max(1, event.maxParticipants)) * 100),
  );

  const pendingRequests = participants.filter((p) => p.status === 'pending');
  const approvedParticipants = participants.filter((p) => p.status === 'approved');
  const otherParticipants = participants.filter(
    (p) => p.status === 'rejected' || p.status === 'cancelled',
  );

  return (
    <div className="mx-auto max-w-5xl px-4 py-6 sm:py-8">
      {/* Top navigation & organizer actions */}
      <div className="mb-5 flex flex-wrap items-center justify-between gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          Назад до карти
        </Link>

        {event.isOrganizer && (
          <div className="flex items-center gap-2">
            <Link
              to={`/events/${event.id}/edit`}
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3.5 py-2 text-xs font-semibold text-slate-200 transition hover:bg-slate-800 hover:text-white"
            >
              <Edit3 className="h-3.5 w-3.5" />
              Редагувати
            </Link>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20"
              >
                <Trash2 className="h-3.5 w-3.5" />
                Видалити
              </button>
            ) : (
              <div className="flex items-center gap-1.5 rounded-xl border border-rose-500/40 bg-rose-950/60 px-2.5 py-1.5 text-xs">
                <span className="text-rose-200">Видалити?</span>
                <button
                  type="button"
                  disabled={actionLoading}
                  onClick={handleDelete}
                  className="rounded-lg bg-rose-600 px-2 py-1 font-semibold text-white hover:bg-rose-500"
                >
                  Так
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmDelete(false)}
                  className="rounded-lg bg-slate-800 px-2 py-1 text-slate-300 hover:text-white"
                >
                  Ні
                </button>
              </div>
            )}
          </div>
        )}
      </div>

      {actionError && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}

      {/* Hero Cover + Main Layout */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Left 2 cols: details & participants */}
        <div className="space-y-6 lg:col-span-2">
          <div className="overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/60">
            {cover && (
              <div className="h-56 w-full overflow-hidden bg-slate-900 sm:h-72">
                <img
                  src={cover}
                  alt={event.title}
                  className="h-full w-full object-cover"
                />
              </div>
            )}

            <div className="p-5 sm:p-6">
              <div className="flex flex-wrap items-center gap-2">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium ${cat.badgeClass}`}
                >
                  <span>{cat.emoji}</span>
                  <span>{cat.label}</span>
                </span>

                {event.visibility === 'group' ? (
                  <span className="inline-flex items-center gap-1 rounded-full border border-amber-500/30 bg-amber-500/15 px-2.5 py-0.5 text-xs font-medium text-amber-300">
                    <Lock className="h-3 w-3" />
                    Група: {event.group?.name ?? 'Приватна'}
                  </span>
                ) : (
                  <span className="rounded-full border border-slate-700 bg-slate-800/80 px-2.5 py-0.5 text-xs text-slate-300">
                    Публічний івент
                  </span>
                )}

                {event.isOrganizer && (
                  <span className="rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2.5 py-0.5 text-xs font-medium text-indigo-300">
                    Ви організатор
                  </span>
                )}
              </div>

              <h1 className="mt-3 text-2xl font-bold text-white sm:text-3xl">
                {event.title}
              </h1>

              <div className="mt-4 flex flex-wrap gap-4 border-y border-slate-800/80 py-3.5 text-sm text-slate-300">
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-indigo-400" />
                  <span>
                    {formatEventDate(event.startsAt)}
                    {event.endsAt ? ` — ${formatEventDate(event.endsAt)}` : ''}
                  </span>
                </div>

                <div className="flex items-center gap-2">
                  <UserAvatar
                    avatarUrl={event.organizer.avatarUrl}
                    username={event.organizer.username}
                    size="xs"
                  />
                  <span>
                    Організатор:{' '}
                    <strong className="text-white">@{event.organizer.username}</strong>
                  </span>
                </div>
              </div>

              <div className="mt-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-slate-400">
                  Опис
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-slate-200">
                  {event.description}
                </p>
              </div>
            </div>
          </div>

          {/* Organizer: Pending Requests Management */}
          {event.isOrganizer && (
            <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
              <div className="flex items-center justify-between">
                <h2 className="flex items-center gap-2 text-base font-bold text-white">
                  <Clock className="h-4 w-4 text-amber-400" />
                  Заявки на участь
                  <span className="rounded-full bg-amber-500/20 px-2 py-0.5 text-xs text-amber-300">
                    {pendingRequests.length}
                  </span>
                </h2>
                <span className="text-xs text-slate-400">
                  Підтверджено: {event.approvedCount} / {event.maxParticipants}
                </span>
              </div>

              {pendingRequests.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">
                  Нових заявок, що очікують на розгляд, зараз немає.
                </p>
              ) : (
                <div className="mt-4 space-y-3">
                  {pendingRequests.map((p) => {
                    const busy = reviewingUserId === p.userId;
                    return (
                      <div
                        key={p.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-4 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2.5">
                            <UserAvatar
                              avatarUrl={p.user.avatarUrl}
                              username={p.user.username}
                              size="md"
                            />
                            <div className="min-w-0">
                              <p className="truncate text-sm font-semibold text-white">
                                @{p.user.username}
                              </p>
                              {p.user.bio && (
                                <p className="truncate text-xs text-slate-400">
                                  {p.user.bio}
                                </p>
                              )}
                            </div>
                          </div>
                          {p.message && (
                            <div className="mt-2.5 flex items-start gap-2 rounded-lg bg-slate-900 px-3 py-2 text-xs text-slate-300">
                              <MessageSquare className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-500" />
                              <span>{p.message}</span>
                            </div>
                          )}
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          <button
                            type="button"
                            disabled={busy || spotsLeft === 0}
                            onClick={() => handleReview(p.userId, 'approved')}
                            title={
                              spotsLeft === 0
                                ? 'Досягнуто ліміт учасників'
                                : 'Схвалити заявку'
                            }
                            className="inline-flex items-center gap-1 rounded-xl bg-emerald-600 px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-500 disabled:opacity-50"
                          >
                            {busy ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <Check className="h-3.5 w-3.5" />
                            )}
                            Схвалити
                          </button>

                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleReview(p.userId, 'rejected')}
                            className="inline-flex items-center gap-1 rounded-xl border border-rose-500/30 bg-rose-500/10 px-3 py-2 text-xs font-semibold text-rose-300 transition hover:bg-rose-500/20 disabled:opacity-50"
                          >
                            <X className="h-3.5 w-3.5" />
                            Відхилити
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {otherParticipants.length > 0 && (
                <div className="mt-5 border-t border-slate-800 pt-4">
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Відхилені / Скасовані ({otherParticipants.length})
                  </p>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {otherParticipants.map((p) => (
                      <span
                        key={p.id}
                        className="rounded-full border border-slate-800 bg-slate-950 px-2.5 py-1 text-xs text-slate-400"
                      >
                        @{p.user.username} ({p.status === 'rejected' ? 'відхилено' : 'скасовано'})
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </section>
          )}

          {/* Approved Participants List */}
          <section className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
            <h2 className="flex items-center gap-2 text-base font-bold text-white">
              <Users className="h-4 w-4 text-indigo-400" />
              Підтверджені учасники ({approvedParticipants.length})
            </h2>

            {approvedParticipants.length === 0 ? (
              <p className="mt-3 text-sm text-slate-400">
                Поки що немає підтверджених учасників. Станьте першим!
              </p>
            ) : (
              <div className="mt-4 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                {approvedParticipants.map((p) => (
                  <div
                    key={p.id}
                    className="flex items-center justify-between gap-2 rounded-xl border border-slate-800 bg-slate-950/60 px-3.5 py-2.5"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <UserAvatar
                        avatarUrl={p.user.avatarUrl}
                        username={p.user.username}
                        size="md"
                      />
                      <span className="truncate text-sm font-medium text-slate-200">
                        @{p.user.username}
                      </span>
                    </div>

                    {event.isOrganizer && (
                      <button
                        type="button"
                        disabled={reviewingUserId === p.userId}
                        onClick={() => handleReview(p.userId, 'rejected')}
                        title="Відхилити учасника"
                        className="rounded-lg p-1 text-slate-500 hover:bg-rose-500/10 hover:text-rose-400"
                      >
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right col: RSVP & Location Privacy Card */}
        <div className="space-y-6">
          {/* Spots & RSVP Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="flex items-center justify-between text-sm">
              <span className="text-slate-400">Учасники</span>
              <span className="font-bold text-white">
                {event.approvedCount} / {event.maxParticipants}
              </span>
            </div>
            <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-slate-800">
              <div
                className="h-full rounded-full bg-gradient-to-r from-indigo-500 to-emerald-400 transition-all"
                style={{ width: `${fillPercent}%` }}
              />
            </div>
            <p className="mt-2 text-xs text-slate-400">
              {spotsLeft > 0
                ? `Залишилось вільних місць: ${spotsLeft}`
                : 'Усі місця зайняті'}
            </p>

            {/* RSVP Controls */}
            {!event.isOrganizer && (
              <div className="mt-5 border-t border-slate-800 pt-4">
                {!isAuthenticated ? (
                  <div className="space-y-3 text-center">
                    <p className="text-xs text-slate-400">
                      Увійдіть, щоб подати заявку на участь та отримати точну локацію після підтвердження.
                    </p>
                    <Link
                      to="/login"
                      className="block w-full rounded-xl bg-indigo-600 py-2.5 text-center text-sm font-semibold text-white transition hover:bg-indigo-500"
                    >
                      Увійти, щоб приєднатись
                    </Link>
                  </div>
                ) : event.myStatus === 'approved' ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3 text-sm font-medium text-emerald-300">
                      <CheckCircle2 className="h-4 w-4 shrink-0" />
                      <span>Вашу заявку підтверджено!</span>
                    </div>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleCancelParticipation}
                      className="w-full rounded-xl border border-slate-700 py-2 text-xs font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                    >
                      Скасувати участь
                    </button>
                  </div>
                ) : event.myStatus === 'pending' ? (
                  <div className="space-y-3">
                    <div className="flex items-center gap-2 rounded-xl border border-amber-500/30 bg-amber-500/10 p-3 text-sm font-medium text-amber-300">
                      <Clock className="h-4 w-4 shrink-0" />
                      <span>Заявка на розгляді організатора</span>
                    </div>
                    <button
                      type="button"
                      disabled={actionLoading}
                      onClick={handleCancelParticipation}
                      className="w-full rounded-xl border border-slate-700 py-2 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
                    >
                      Скасувати заявку
                    </button>
                  </div>
                ) : event.myStatus === 'rejected' ? (
                  <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                    <XCircle className="h-4 w-4 shrink-0" />
                    <span>Організатор відхилив вашу заявку</span>
                  </div>
                ) : (
                  <div className="space-y-3">
                    <textarea
                      rows={3}
                      maxLength={500}
                      value={joinMessage}
                      onChange={(e) => setJoinMessage(e.target.value)}
                      placeholder="Коротке повідомлення організатору (необов’язково)…"
                      className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950/80 p-3 text-xs text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                    />
                    <button
                      type="button"
                      disabled={actionLoading || spotsLeft === 0}
                      onClick={handleApply}
                      className="flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50"
                    >
                      {actionLoading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Send className="h-4 w-4" />
                      )}
                      {spotsLeft === 0 ? 'Місць немає' : 'Подати заявку'}
                    </button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Location & Privacy Card */}
          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <h2 className="flex items-center gap-2 text-sm font-bold text-white">
                <MapPin className="h-4 w-4 text-indigo-400" />
                Локація
              </h2>

              {event.hasExactLocationAccess ? (
                <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/15 px-2 py-0.5 text-[11px] font-medium text-emerald-300">
                  <ShieldCheck className="h-3 w-3" />
                  Точна адреса відкрита
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-2 py-0.5 text-[11px] font-medium text-indigo-300">
                  <ShieldAlert className="h-3 w-3" />
                  Приблизна зона
                </span>
              )}
            </div>

            <EventLocationMiniMap event={event} />

            <div className="mt-3.5 space-y-2 text-sm">
              <p className="text-slate-300">
                <span className="text-slate-500">Місто / район: </span>
                <strong className="text-white">
                  {event.city}
                  {event.district ? `, ${event.district}` : ''}
                </strong>
              </p>

              {event.hasExactLocationAccess ? (
                <>
                  <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
                    <p className="text-xs font-medium text-emerald-400">
                      Точна адреса зустрічі
                    </p>
                    <p className="mt-0.5 text-sm font-semibold text-white">
                      {event.exactAddress}
                    </p>
                  </div>

                  {event.organizerContact && (
                    <div className="rounded-xl border border-emerald-500/25 bg-emerald-500/10 p-3">
                      <p className="text-xs font-medium text-emerald-400">
                        Контакт організатора
                      </p>
                      <div className="mt-0.5 text-sm">
                        {renderContactLink(event.organizerContact)}
                      </div>
                    </div>
                  )}
                </>
              ) : (
                <div className="rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs leading-relaxed text-slate-400">
                  Показано приблизну зону радіусом ~{event.approxRadiusM} м. Точна
                  адреса, точка на карті та контакт організатора відкриються одразу
                  після підтвердження вашої заявки.
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
