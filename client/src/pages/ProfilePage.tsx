import {
  useEffect,
  useState,
  type ChangeEvent,
  type KeyboardEvent,
  type SubmitEvent,
} from 'react';
import {
  AlertCircle,
  Calendar,
  Check,
  ImagePlus,
  Loader2,
  Mail,
  Plus,
  Save,
  Sparkles,
  Trash2,
  User,
  X,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { usersApi } from '../api/users';
import { ApiError, uploadImage } from '../api/client';
import { UserAvatar } from '../components/common/UserAvatar';

const SUGGESTED_INTERESTS = [
  'Настільні ігри',
  'Кава',
  'Біг',
  'Велоспорт',
  'IT / Нетворкінг',
  'Подорожі',
  'Кіно',
  'Музика',
  'Волейбол',
  'Прогулянки',
];

const MAX_INTERESTS = 15;

export function ProfilePage() {
  const { user, refreshUser } = useAuth();

  const [username, setUsername] = useState(user?.username ?? '');
  const [bio, setBio] = useState(user?.bio ?? '');
  const [avatarUrl, setAvatarUrl] = useState(user?.avatarUrl ?? '');
  const [interests, setInterests] = useState<string[]>(user?.interests ?? []);
  const [interestInput, setInterestInput] = useState('');

  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  useEffect(() => {
    if (!user) return;
    setUsername(user.username);
    setBio(user.bio ?? '');
    setAvatarUrl(user.avatarUrl ?? '');
    setInterests(user.interests ?? []);
  }, [user]);

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setError(null);
    setSuccess(null);
    try {
      const uploaded = await uploadImage(file, 'avatars');
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося завантажити аватарку.',
      );
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const addInterest = (raw: string) => {
    const value = raw.trim().slice(0, 40);
    if (!value) return;
    if (interests.length >= MAX_INTERESTS) return;
    if (interests.some((i) => i.toLowerCase() === value.toLowerCase())) {
      setInterestInput('');
      return;
    }
    setInterests((prev) => [...prev, value]);
    setInterestInput('');
  };

  const handleInterestKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter' || e.key === ',') {
      e.preventDefault();
      addInterest(interestInput);
    }
  };

  const removeInterest = (target: string) => {
    setInterests((prev) => prev.filter((item) => item !== target));
  };

  const handleSubmit = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError(null);
    setSuccess(null);
    setSaving(true);

    try {
      await usersApi.updateMe({
        username: username.trim(),
        bio: bio.trim(),
        avatarUrl,
        interests,
      });
      await refreshUser();
      setSuccess('Профіль успішно оновлено.');
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося зберегти зміни профілю.',
      );
    } finally {
      setSaving(false);
    }
  };

  if (!user) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  const joinedDate = new Intl.DateTimeFormat('uk-UA', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(user.createdAt));

  return (
    <div className="mx-auto max-w-3xl px-4 py-8">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Мій профіль</h1>
        <p className="mt-1 text-sm text-slate-400">
          Керуйте своїми даними, аватаркою та інтересами
        </p>
      </div>

      {error && (
        <div className="mb-5 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-300">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {success && (
        <div className="mb-5 flex items-center gap-2.5 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-300">
          <Check className="h-4 w-4 shrink-0" />
          <span>{success}</span>
        </div>
      )}

      <form
        onSubmit={handleSubmit}
        className="space-y-6 rounded-2xl border border-slate-800 bg-slate-900/70 p-6 sm:p-8"
      >
        {/* Avatar section */}
        <div className="flex flex-col items-start gap-5 border-b border-slate-800 pb-6 sm:flex-row sm:items-center">
          <UserAvatar
            avatarUrl={avatarUrl || null}
            username={username || user.username}
            size="xl"
            className="ring-2 ring-indigo-500/30"
          />

          <div className="space-y-2.5">
            <div>
              <h2 className="text-base font-bold text-white">Фото профілю</h2>
              <p className="text-xs text-slate-400">
                JPG, PNG або WebP. Його бачать організатори івентів та учасники ваших груп.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800">
                {uploadingAvatar ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <ImagePlus className="h-3.5 w-3.5 text-indigo-400" />
                )}
                {avatarUrl ? 'Змінити аватарку' : 'Завантажити аватарку'}
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  disabled={uploadingAvatar}
                  className="hidden"
                />
              </label>

              {avatarUrl && (
                <button
                  type="button"
                  onClick={() => setAvatarUrl('')}
                  className="inline-flex items-center gap-1 rounded-xl border border-slate-800 px-3 py-2 text-xs font-medium text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Видалити
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Account info */}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Ім’я користувача (username) *
            </label>
            <div className="relative">
              <User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="text"
                required
                minLength={3}
                maxLength={30}
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                className="w-full rounded-xl border border-slate-700 bg-slate-950/80 py-2.5 pl-10 pr-3 text-sm text-white outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
              />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Унікальний нікнейм (3–30 символів)
            </p>
          </div>

          <div>
            <label className="mb-1.5 block text-sm font-medium text-slate-300">
              Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-500" />
              <input
                type="email"
                value={user.email}
                disabled
                className="w-full cursor-not-allowed rounded-xl border border-slate-800 bg-slate-950/40 py-2.5 pl-10 pr-3 text-sm text-slate-400"
              />
            </div>
            <p className="mt-1 flex items-center gap-1 text-xs text-slate-500">
              <Calendar className="h-3 w-3" />У SquadUp з {joinedDate}
            </p>
          </div>
        </div>

        {/* Bio */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="text-sm font-medium text-slate-300">Про себе</label>
            <span className="text-xs text-slate-500">{bio.length}/500</span>
          </div>
          <textarea
            rows={3}
            maxLength={500}
            value={bio}
            onChange={(e) => setBio(e.target.value)}
            placeholder="Розкажіть коротко про себе, улюблені активності чи формат зустрічей..."
            className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
          />
        </div>

        {/* Interests */}
        <div>
          <div className="mb-1.5 flex items-center justify-between">
            <label className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-300">
              <Sparkles className="h-4 w-4 text-indigo-400" />
              Інтереси
            </label>
            <span className="text-xs text-slate-500">
              {interests.length}/{MAX_INTERESTS}
            </span>
          </div>

          <div className="flex gap-2">
            <input
              type="text"
              maxLength={40}
              value={interestInput}
              onChange={(e) => setInterestInput(e.target.value)}
              onKeyDown={handleInterestKeyDown}
              disabled={interests.length >= MAX_INTERESTS}
              placeholder="Додайте інтерес і натисніть Enter..."
              className="flex-1 rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500 disabled:opacity-50"
            />
            <button
              type="button"
              disabled={!interestInput.trim() || interests.length >= MAX_INTERESTS}
              onClick={() => addInterest(interestInput)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800 disabled:opacity-40"
            >
              <Plus className="h-4 w-4" />
              Додати
            </button>
          </div>

          {interests.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {interests.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1.5 rounded-full border border-indigo-500/30 bg-indigo-500/15 px-3 py-1 text-xs font-medium text-indigo-200"
                >
                  {tag}
                  <button
                    type="button"
                    onClick={() => removeInterest(tag)}
                    aria-label={`Видалити ${tag}`}
                    className="rounded-full p-0.5 text-indigo-300 hover:bg-indigo-500/30 hover:text-white"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
          )}

          {/* Suggestions */}
          <div className="mt-3">
            <p className="mb-1.5 text-xs text-slate-500">Швидкий вибір:</p>
            <div className="flex flex-wrap gap-1.5">
              {SUGGESTED_INTERESTS.filter(
                (s) => !interests.some((i) => i.toLowerCase() === s.toLowerCase()),
              ).map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  disabled={interests.length >= MAX_INTERESTS}
                  onClick={() => addInterest(suggestion)}
                  className="rounded-full border border-slate-800 bg-slate-950/70 px-2.5 py-1 text-xs text-slate-400 transition hover:border-indigo-500/40 hover:text-indigo-300 disabled:opacity-40"
                >
                  + {suggestion}
                </button>
              ))}
            </div>
          </div>
        </div>

        <div className="flex justify-end border-t border-slate-800 pt-5">
          <button
            type="submit"
            disabled={saving || uploadingAvatar}
            className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {saving ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Save className="h-4 w-4" />
            )}
            Зберегти профіль
          </button>
        </div>
      </form>
    </div>
  );
}
