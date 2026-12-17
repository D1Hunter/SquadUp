import { useEffect, useState, type ChangeEvent, type SubmitEvent } from 'react';
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  ImagePlus,
  Loader2,
  MapPin,
  Save,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { eventsApi } from '../api/events';
import { groupsApi } from '../api/groups';
import { ApiError, uploadImage } from '../api/client';
import { EVENT_CATEGORIES } from '../constants/categories';
import type {
  EventCategory,
  EventVisibility,
  GroupSummary,
} from '../types';
import { LocationPickerMap } from '../components/map/LocationPickerMap';
import { resolveMediaUrl, toLocalDateTimeInput } from '../utils/geo';

function getDefaultStartsAt(): string {
  const d = new Date();
  d.setHours(d.getHours() + 3, 0, 0, 0);
  return toLocalDateTimeInput(d.toISOString());
}

export function EventFormPage() {
  const { id } = useParams<{ id: string }>();
  const [searchParams] = useSearchParams();
  const preselectedGroupId = searchParams.get('groupId');
  const isEditMode = Boolean(id);
  const navigate = useNavigate();

  const [loadingInit, setLoadingInit] = useState(true);
  const [groups, setGroups] = useState<GroupSummary[]>([]);

  // Form fields
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState<EventCategory>('coffee');
  const [visibility, setVisibility] = useState<EventVisibility>('public');
  const [groupId, setGroupId] = useState('');
  const [startsAt, setStartsAt] = useState(getDefaultStartsAt);
  const [endsAt, setEndsAt] = useState('');
  const [maxParticipants, setMaxParticipants] = useState(10);
  const [city, setCity] = useState('Київ');
  const [district, setDistrict] = useState('');
  const [exactAddress, setExactAddress] = useState('');
  const [organizerContact, setOrganizerContact] = useState('');
  const [coverUrl, setCoverUrl] = useState<string | null>(null);
  const [approxRadiusM, setApproxRadiusM] = useState(500);

  // Map coordinates
  const [exactLat, setExactLat] = useState<number | null>(null);
  const [exactLng, setExactLng] = useState<number | null>(null);
  const [approxLat, setApproxLat] = useState<number | null>(null);
  const [approxLng, setApproxLng] = useState<number | null>(null);

  const [uploadingCover, setUploadingCover] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    const load = async () => {
      try {
        const myGroups = await groupsApi.getMyGroups().catch(() => []);
        if (!active) return;

        // Only groups where user can create events
        const allowedGroups = myGroups.filter(
          (g) =>
            g.allowMemberEvents ||
            g.myRole === 'owner' ||
            g.myRole === 'admin',
        );
        setGroups(allowedGroups);

        if (!isEditMode && preselectedGroupId) {
          const match = allowedGroups.find((g) => g.id === preselectedGroupId);
          if (match) {
            setVisibility('group');
            setGroupId(match.id);
          }
        }

        if (isEditMode && id) {
          const ev = await eventsApi.getEventById(id);
          if (!active) return;
          if (!ev.isOrganizer) {
            setError('Редагувати івент може лише його організатор.');
            return;
          }
          setTitle(ev.title);
          setDescription(ev.description);
          setCategory(ev.category);
          setVisibility(ev.visibility);
          setGroupId(ev.groupId ?? '');
          setStartsAt(toLocalDateTimeInput(ev.startsAt));
          setEndsAt(ev.endsAt ? toLocalDateTimeInput(ev.endsAt) : '');
          setMaxParticipants(ev.maxParticipants);
          setCity(ev.city);
          setDistrict(ev.district ?? '');
          setExactAddress(ev.exactAddress ?? '');
          setOrganizerContact(ev.organizerContact ?? '');
          setCoverUrl(ev.coverUrl);
          setApproxRadiusM(ev.approxRadiusM);
          setExactLat(ev.exactLat ?? ev.approxLat);
          setExactLng(ev.exactLng ?? ev.approxLng);
          setApproxLat(ev.approxLat);
          setApproxLng(ev.approxLng);
        }
      } catch (err) {
        if (!active) return;
        setError(
          err instanceof ApiError
            ? err.message
            : 'Не вдалося завантажити дані форми.',
        );
      } finally {
        if (active) setLoadingInit(false);
      }
    };

    void load();
    return () => {
      active = false;
    };
  }, [id, isEditMode]);

  const handleCoverUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingCover(true);
    setError(null);
    try {
      const res = await uploadImage(file, 'events');
      setCoverUrl(res.url);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося завантажити обкладинку (макс. 5 МБ, JPG/PNG/WebP).',
      );
    } finally {
      setUploadingCover(false);
      e.target.value = '';
    }
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);

    if (
      exactLat === null ||
      exactLng === null ||
      approxLat === null ||
      approxLng === null
    ) {
      setError('Оберіть точну локацію зустрічі на карті.');
      return;
    }

    if (!isEditMode && visibility === 'group' && !groupId) {
      setError('Оберіть групу для групового івенту.');
      return;
    }

    setSubmitting(true);
    try {
      const startsIso = new Date(startsAt).toISOString();
      const endsIso = endsAt ? new Date(endsAt).toISOString() : undefined;

      if (isEditMode && id) {
        const updated = await eventsApi.updateEvent(id, {
          title: title.trim(),
          description: description.trim(),
          coverUrl: coverUrl ?? null,
          category,
          startsAt: startsIso,
          endsAt: endsIso ?? null,
          maxParticipants: Number(maxParticipants),
          city: city.trim(),
          district: district.trim() || null,
          approxLat,
          approxLng,
          approxRadiusM: Number(approxRadiusM),
          exactLat,
          exactLng,
          exactAddress: exactAddress.trim(),
          organizerContact: organizerContact.trim() || null,
        });
        navigate(`/events/${updated.id}`, { replace: true });
      } else {
        const created = await eventsApi.createEvent({
          title: title.trim(),
          description: description.trim(),
          coverUrl: coverUrl ?? undefined,
          category,
          visibility,
          groupId: visibility === 'group' ? groupId : undefined,
          startsAt: startsIso,
          endsAt: endsIso,
          maxParticipants: Number(maxParticipants),
          city: city.trim(),
          district: district.trim() || undefined,
          approxLat,
          approxLng,
          approxRadiusM: Number(approxRadiusM),
          exactLat,
          exactLng,
          exactAddress: exactAddress.trim(),
          organizerContact: organizerContact.trim() || undefined,
        });
        navigate(`/events/${created.id}`, { replace: true });
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося зберегти івент. Перевірте введені дані.',
      );
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingInit) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 sm:py-8">
      <div className="mb-5">
        <Link
          to={isEditMode && id ? `/events/${id}` : '/'}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          {isEditMode ? 'Назад до івенту' : 'Назад до карти'}
        </Link>
        <h1 className="mt-2 text-2xl font-bold text-white">
          {isEditMode ? 'Редагувати івент' : 'Створити новий івент'}
        </h1>
        <p className="mt-1 text-sm text-slate-400">
          Вкажіть деталі події та оберіть точку на карті. Точна адреса буде
          прихована до підтвердження заявок.
        </p>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-200">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-6">
        {/* Basic Info */}
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
          <h2 className="text-base font-semibold text-white">Основна інформація</h2>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Назва івенту *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={160}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Наприклад: Вечір настільних ігор на Подолі"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Опис *
            </label>
            <textarea
              required
              minLength={10}
              maxLength={5000}
              rows={4}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Розкажіть про формат зустрічі, що взяти з собою, кого чекаєте…"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 p-3.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>

          {/* Cover Upload */}
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Обкладинка (необов’язково)
            </label>
            {coverUrl ? (
              <div className="relative overflow-hidden rounded-xl border border-slate-700">
                <img
                  src={resolveMediaUrl(coverUrl) ?? ''}
                  alt="Обкладинка"
                  className="h-44 w-full object-cover"
                />
                <button
                  type="button"
                  onClick={() => setCoverUrl(null)}
                  className="absolute right-2.5 top-2.5 inline-flex items-center gap-1 rounded-lg bg-slate-950/85 px-2.5 py-1.5 text-xs font-medium text-rose-300 hover:bg-slate-900"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Прибрати
                </button>
              </div>
            ) : (
              <label className="flex cursor-pointer items-center justify-center gap-2 rounded-xl border border-dashed border-slate-700 bg-slate-950/50 py-6 text-sm text-slate-400 transition hover:border-indigo-500/60 hover:text-slate-200">
                {uploadingCover ? (
                  <Loader2 className="h-5 w-5 animate-spin text-indigo-400" />
                ) : (
                  <ImagePlus className="h-5 w-5 text-indigo-400" />
                )}
                <span>
                  {uploadingCover
                    ? 'Завантаження зображення…'
                    : 'Натисніть, щоб завантажити обкладинку (до 5 МБ)'}
                </span>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/gif"
                  onChange={handleCoverUpload}
                  className="hidden"
                />
              </label>
            )}
          </div>

          {/* Category & Max Participants */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Категорія *
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as EventCategory)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              >
                {EVENT_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.emoji} {c.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Макс. учасників *
              </label>
              <input
                type="number"
                required
                min={2}
                max={1000}
                value={maxParticipants}
                onChange={(e) => setMaxParticipants(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Dates */}
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Початок *
              </label>
              <input
                type="datetime-local"
                required
                value={startsAt}
                onChange={(e) => setStartsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Завершення (необов’язково)
              </label>
              <input
                type="datetime-local"
                value={endsAt}
                onChange={(e) => setEndsAt(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          {/* Visibility (only on create) */}
          {!isEditMode && (
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  Видимість
                </label>
                <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-950 p-1">
                  <button
                    type="button"
                    onClick={() => setVisibility('public')}
                    className={`rounded-lg py-2 text-xs font-semibold transition ${
                      visibility === 'public'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Публічний
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisibility('group')}
                    disabled={groups.length === 0}
                    title={
                      groups.length === 0
                        ? 'Ви ще не є учасником жодної групи з правом створювати івенти'
                        : ''
                    }
                    className={`rounded-lg py-2 text-xs font-semibold transition disabled:opacity-40 ${
                      visibility === 'group'
                        ? 'bg-indigo-600 text-white'
                        : 'text-slate-400 hover:text-white'
                    }`}
                  >
                    Для групи
                  </button>
                </div>
              </div>

              {visibility === 'group' && (
                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-300">
                    Оберіть групу *
                  </label>
                  <select
                    required
                    value={groupId}
                    onChange={(e) => setGroupId(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
                  >
                    <option value="">— Оберіть групу —</option>
                    {groups.map((g) => (
                      <option key={g.id} value={g.id}>
                        {g.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>
          )}
        </section>

        {/* Location & Privacy */}
        <section className="space-y-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="flex items-center gap-2 text-base font-semibold text-white">
              <MapPin className="h-4 w-4 text-indigo-400" />
              Локація та приватність
            </h2>
            <span className="inline-flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-xs text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              Точна точка прихована до схвалення
            </span>
          </div>

          <p className="text-xs leading-relaxed text-slate-400">
            Натисніть на карту, щоб поставити{' '}
            <strong className="text-emerald-400">зелену точну точку</strong>{' '}
            зустрічі. <strong className="text-indigo-400">Фіолетове коло</strong>{' '}
            — це приблизна зона, яку бачитимуть гості до підтвердження заявки (її
            центр можна перетягнути вручну).
          </p>

          <LocationPickerMap
            exactLat={exactLat}
            exactLng={exactLng}
            approxLat={approxLat}
            approxLng={approxLng}
            approxRadiusM={approxRadiusM}
            onLocationChange={({ exactLat: eLat, exactLng: eLng, approxLat: aLat, approxLng: aLng }) => {
              setExactLat(eLat);
              setExactLng(eLng);
              setApproxLat(aLat);
              setApproxLng(aLng);
            }}
          />

          {exactLat !== null && exactLng !== null && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl bg-slate-950/70 px-3.5 py-2 text-xs text-slate-400">
              <span>
                Точна точка:{' '}
                <code className="text-emerald-300">
                  {exactLat.toFixed(5)}, {exactLng.toFixed(5)}
                </code>
              </span>
              <span>
                Радіус публічної зони:{' '}
                <strong className="text-indigo-300">{approxRadiusM} м</strong>
              </span>
            </div>
          )}

          <div>
            <div className="mb-1 flex items-center justify-between text-xs text-slate-400">
              <span>Радіус приблизної зони (100 м – 3000 м)</span>
              <span className="font-semibold text-indigo-300">{approxRadiusM} м</span>
            </div>
            <input
              type="range"
              min={100}
              max={3000}
              step={50}
              value={approxRadiusM}
              onChange={(e) => setApproxRadiusM(Number(e.target.value))}
              className="w-full accent-indigo-500"
            />
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Місто (публічно) *
              </label>
              <input
                type="text"
                required
                minLength={2}
                maxLength={120}
                value={city}
                onChange={(e) => setCity(e.target.value)}
                placeholder="Київ"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>

            <div>
              <label className="mb-1.5 block text-sm font-medium text-slate-300">
                Район (публічно)
              </label>
              <input
                type="text"
                maxLength={120}
                value={district}
                onChange={(e) => setDistrict(e.target.value)}
                placeholder="Поділ / Центр"
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500"
              />
            </div>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Точна адреса (відкриється після схвалення) *
            </label>
            <input
              type="text"
              required
              minLength={3}
              maxLength={500}
              value={exactAddress}
              onChange={(e) => setExactAddress(e.target.value)}
              placeholder="вул. Сагайдачного, 25, кав’ярня «…», 2-й поверх"
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Контакт організатора (відкриється після схвалення)
            </label>
            <input
              type="text"
              maxLength={255}
              value={organizerContact}
              onChange={(e) => setOrganizerContact(e.target.value)}
              placeholder="@telegram_username або https://t.me/..."
              className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
            />
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <Link
            to={isEditMode && id ? `/events/${id}` : '/'}
            className="rounded-xl border border-slate-700 px-5 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white"
          >
            Скасувати
          </Link>
          <button
            type="submit"
            disabled={submitting || uploadingCover}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-6 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            {isEditMode ? 'Зберегти зміни' : 'Опублікувати івент'}
          </button>
        </div>
      </form>
    </div>
  );
}
