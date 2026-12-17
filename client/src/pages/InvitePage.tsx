import { useEffect, useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  LogIn,
  UserPlus,
  Users,
} from 'lucide-react';
import { groupsApi } from '../api/groups';
import { ApiError } from '../api/client';
import { useAuth } from '../context/AuthContext';
import type { InviteCodePreview } from '../types';
import { formatEventDate, resolveMediaUrl } from '../utils/geo';

export function InvitePage() {
  const { code } = useParams<{ code: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { isAuthenticated, isLoading: authLoading } = useAuth();

  const [preview, setPreview] = useState<InviteCodePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!code) {
      setError('Некоректне посилання-запрошення.');
      setLoading(false);
      return;
    }

    groupsApi
      .previewInviteByCode(code)
      .then(setPreview)
      .catch((err) => {
        if (err instanceof ApiError && err.status === 404) {
          setError('Посилання-запрошення не знайдено.');
        } else {
          setError('Не вдалося завантажити інформацію про запрошення.');
        }
      })
      .finally(() => setLoading(false));
  }, [code]);

  const handleJoin = async () => {
    if (!code) return;
    setJoining(true);
    setError(null);
    try {
      const group = await groupsApi.joinByInviteCode(code);
      navigate(`/groups/${group.id}`, { replace: true });
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося приєднатися до групи.',
      );
    } finally {
      setJoining(false);
    }
  };

  if (loading || authLoading) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  if (!preview) {
    return (
      <div className="flex min-h-[65vh] items-center justify-center px-4">
        <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/70 p-8 text-center">
          <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
          <h1 className="mt-4 text-xl font-bold text-white">
            Запрошення недоступне
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            {error ?? 'Це посилання недійсне або було видалено.'}
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center justify-center rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
          >
            На карту івентів
          </Link>
        </div>
      </div>
    );
  }

  const avatarSrc = resolveMediaUrl(preview.group.avatarUrl);

  return (
    <div className="flex min-h-[calc(100vh-4rem)] items-center justify-center px-4 py-10">
      <div className="w-full max-w-md rounded-2xl border border-slate-800 bg-slate-900/75 p-6 text-center shadow-2xl shadow-black/40 sm:p-8">
        <p className="text-xs font-semibold uppercase tracking-wider text-indigo-400">
          Запрошення до приватної групи
        </p>

        <div className="mt-5 flex justify-center">
          {avatarSrc ? (
            <img
              src={avatarSrc}
              alt={preview.group.name}
              className="h-20 w-20 rounded-2xl border border-slate-700 object-cover shadow-lg"
            />
          ) : (
            <div className="flex h-20 w-20 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
              <Users className="h-9 w-9" />
            </div>
          )}
        </div>

        <h1 className="mt-4 text-2xl font-bold text-white">
          {preview.group.name}
        </h1>

        {preview.group.description && (
          <p className="mt-2 text-sm text-slate-400">
            {preview.group.description}
          </p>
        )}

        <div className="mt-4 inline-flex items-center gap-1.5 rounded-full border border-slate-800 bg-slate-950/70 px-3 py-1 text-xs font-medium text-slate-300">
          <Users className="h-3.5 w-3.5 text-indigo-400" />
          {preview.group.memberCount}{' '}
          {preview.group.memberCount === 1 ? 'учасник' : 'учасників'}
        </div>

        {preview.expiresAt && preview.isValid && (
          <p className="mt-2 text-xs text-slate-500">
            Діє до {formatEventDate(preview.expiresAt)}
          </p>
        )}

        {error && (
          <div className="mt-5 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-left text-sm text-rose-300">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {!preview.isValid ? (
          <div className="mt-6 rounded-xl border border-amber-500/30 bg-amber-500/10 p-4 text-sm text-amber-200">
            Це посилання-запрошення більше не активне (термін дії вийшов, вичерпано ліміт або його відкликано).
          </div>
        ) : isAuthenticated ? (
          <button
            type="button"
            disabled={joining}
            onClick={handleJoin}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-3 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
          >
            {joining ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <CheckCircle2 className="h-4 w-4" />
            )}
            Приєднатися до групи
          </button>
        ) : (
          <div className="mt-6 space-y-3">
            <p className="text-xs text-slate-400">
              Увійдіть або створіть акаунт, щоб приєднатися до групи
            </p>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Link
                to="/login"
                state={{ from: location }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                <LogIn className="h-4 w-4" />
                Увійти
              </Link>
              <Link
                to="/register"
                state={{ from: location }}
                className="flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 py-2.5 text-sm font-medium text-slate-200 transition hover:bg-slate-800"
              >
                <UserPlus className="h-4 w-4" />
                Реєстрація
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
