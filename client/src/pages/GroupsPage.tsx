import { useCallback, useEffect, useState, type ChangeEvent, type SubmitEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  Crown,
  ImagePlus,
  Loader2,
  Mail,
  Plus,
  Shield,
  Users,
  X,
} from 'lucide-react';
import { groupsApi } from '../api/groups';
import { ApiError, uploadImage } from '../api/client';
import type { DirectInviteForUser, GroupRole, GroupSummary } from '../types';
import { resolveMediaUrl } from '../utils/geo';
import { UserAvatar } from '../components/common/UserAvatar';

const ROLE_META: Record<GroupRole, { label: string; className: string }> = {
  owner: {
    label: 'Власник',
    className: 'border-amber-500/30 bg-amber-500/15 text-amber-300',
  },
  admin: {
    label: 'Адмін',
    className: 'border-indigo-500/30 bg-indigo-500/15 text-indigo-300',
  },
  member: {
    label: 'Учасник',
    className: 'border-slate-700 bg-slate-800/80 text-slate-300',
  },
};

function GroupAvatar({
  avatarUrl,
  name,
}: {
  avatarUrl: string | null;
  name: string;
}) {
  const src = resolveMediaUrl(avatarUrl);
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className="h-12 w-12 shrink-0 rounded-xl border border-slate-700/80 object-cover"
      />
    );
  }
  return (
    <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
      <Users className="h-5 w-5" />
    </div>
  );
}

export function GroupsPage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') === 'invites' ? 'invites' : 'groups';

  const [tab, setTab] = useState<'groups' | 'invites'>(initialTab);
  const [groups, setGroups] = useState<GroupSummary[]>([]);
  const [invites, setInvites] = useState<DirectInviteForUser[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Create group modal state
  const [showCreate, setShowCreate] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [allowMemberEvents, setAllowMemberEvents] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [creating, setCreating] = useState(false);
  const [createError, setCreateError] = useState<string | null>(null);

  // Invite action state
  const [busyInviteId, setBusyInviteId] = useState<string | null>(null);

  const loadData = useCallback(async () => {
    setError(null);
    try {
      const [myGroups, myInvites] = await Promise.all([
        groupsApi.getMyGroups(),
        groupsApi.getMyDirectInvites(),
      ]);
      setGroups(myGroups);
      setInvites(myInvites);
    } catch {
      setError('Не вдалося завантажити список груп та запрошень.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  useEffect(() => {
    const paramTab = searchParams.get('tab');
    if (paramTab === 'invites') {
      setTab('invites');
    } else if (paramTab === 'groups') {
      setTab('groups');
    }
  }, [searchParams]);

  const switchTab = (next: 'groups' | 'invites') => {
    setTab(next);
    setSearchParams(next === 'invites' ? { tab: 'invites' } : {}, { replace: true });
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setCreateError(null);
    try {
      const uploaded = await uploadImage(file, 'groups');
      setAvatarUrl(uploaded.url);
    } catch (err) {
      setCreateError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося завантажити зображення.',
      );
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleCreateGroup = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreateError(null);
    setCreating(true);
    try {
      const created = await groupsApi.create({
        name: name.trim(),
        description: description.trim() || undefined,
        avatarUrl: avatarUrl || undefined,
        allowMemberEvents,
      });
      setShowCreate(false);
      setName('');
      setDescription('');
      setAvatarUrl('');
      setAllowMemberEvents(true);
      navigate(`/groups/${created.id}`);
    } catch (err) {
      setCreateError(
        err instanceof ApiError ? err.message : 'Не вдалося створити групу.',
      );
    } finally {
      setCreating(false);
    }
  };

  const handleRespondInvite = async (
    inviteId: string,
    action: 'accept' | 'decline',
  ) => {
    setBusyInviteId(inviteId);
    setError(null);
    try {
      if (action === 'accept') {
        const joinedGroup = await groupsApi.acceptDirectInvite(inviteId);
        navigate(`/groups/${joinedGroup.id}`);
      } else {
        await groupsApi.declineDirectInvite(inviteId);
        setInvites((prev) => prev.filter((item) => item.invite.id !== inviteId));
      }
    } catch (err) {
      setError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося обробити запрошення.',
      );
    } finally {
      setBusyInviteId(null);
    }
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-white">Мої групи</h1>
          <p className="mt-1 text-sm text-slate-400">
            Приватні спільноти для друзів та закритих зустрічей
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowCreate(true)}
          className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500"
        >
          <Plus className="h-4 w-4" />
          Створити групу
        </button>
      </div>

      {error && (
        <div className="mb-6 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          {error}
        </div>
      )}

      {/* Tabs */}
      <div className="mb-6 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => switchTab('groups')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
            tab === 'groups'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Users className="h-4 w-4" />
          Мої групи ({groups.length})
        </button>
        <button
          type="button"
          onClick={() => switchTab('invites')}
          className={`inline-flex items-center gap-2 rounded-xl px-4 py-2 text-sm font-medium transition ${
            tab === 'invites'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Mail className="h-4 w-4" />
          Запрошення
          {invites.length > 0 && (
            <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[11px] font-semibold leading-none text-white">
              {invites.length}
            </span>
          )}
        </button>
      </div>

      {tab === 'groups' ? (
        groups.length === 0 ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-600" />
            <p className="mt-3 text-base font-semibold text-white">
              У вас ще немає груп
            </p>
            <p className="mt-1 text-sm text-slate-400">
              Створіть власну приватну групу або приєднайтесь за посиланням-запрошенням.
            </p>
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white transition hover:bg-indigo-500"
            >
              <Plus className="h-4 w-4" />
              Створити першу групу
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {groups.map((group) => {
              const roleInfo = ROLE_META[group.myRole];
              return (
                <Link
                  key={group.id}
                  to={`/groups/${group.id}`}
                  className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-5 transition hover:border-indigo-500/50 hover:bg-slate-900"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3">
                      <GroupAvatar avatarUrl={group.avatarUrl} name={group.name} />
                      <span
                        className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${roleInfo.className}`}
                      >
                        {group.myRole === 'owner' && <Crown className="h-3 w-3" />}
                        {group.myRole === 'admin' && <Shield className="h-3 w-3" />}
                        {roleInfo.label}
                      </span>
                    </div>

                    <h2 className="mt-3.5 line-clamp-1 text-lg font-bold text-white group-hover:text-indigo-300">
                      {group.name}
                    </h2>
                    {group.description ? (
                      <p className="mt-1.5 line-clamp-2 text-sm text-slate-400">
                        {group.description}
                      </p>
                    ) : (
                      <p className="mt-1.5 text-sm italic text-slate-500">
                        Без опису
                      </p>
                    )}
                  </div>

                  <div className="mt-4 flex items-center justify-between border-t border-slate-800/80 pt-3 text-xs text-slate-400">
                    <span className="inline-flex items-center gap-1.5 font-medium text-slate-300">
                      <Users className="h-3.5 w-3.5 text-indigo-400" />
                      {group.memberCount}{' '}
                      {group.memberCount === 1 ? 'учасник' : 'учасників'}
                    </span>
                    <span className="text-slate-500">
                      {group.allowMemberEvents
                        ? 'Івенти для всіх'
                        : 'Івенти лише адмінам'}
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )
      ) : invites.length === 0 ? (
        <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
          <Mail className="mx-auto h-10 w-10 text-slate-600" />
          <p className="mt-3 text-base font-semibold text-white">
            Немає активних запрошень
          </p>
          <p className="mt-1 text-sm text-slate-400">
            Коли вас запросять до приватної групи за username або email, запрошення з’явиться тут.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {invites.map(({ invite, group, invitedBy }) => {
            const isBusy = busyInviteId === invite.id;
            return (
              <div
                key={invite.id}
                className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-800 bg-slate-900/60 p-5 sm:flex-row sm:items-center"
              >
                <div className="flex items-start gap-3.5">
                  <GroupAvatar avatarUrl={group.avatarUrl} name={group.name} />
                  <div className="min-w-0">
                    <h3 className="text-base font-bold text-white">{group.name}</h3>
                    {group.description && (
                      <p className="mt-0.5 line-clamp-2 text-sm text-slate-400">
                        {group.description}
                      </p>
                    )}
                    <div className="mt-2 flex items-center gap-1.5 text-xs text-slate-400">
                      <span>Запросив:</span>
                      <UserAvatar
                        avatarUrl={invitedBy.avatarUrl}
                        username={invitedBy.username}
                        size="xs"
                      />
                      <span className="font-medium text-slate-200">
                        {invitedBy.username}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="flex shrink-0 items-center gap-2">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRespondInvite(invite.id, 'decline')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50 sm:flex-none"
                  >
                    <X className="h-4 w-4" />
                    Відхилити
                  </button>
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleRespondInvite(invite.id, 'accept')}
                    className="inline-flex flex-1 items-center justify-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-50 sm:flex-none"
                  >
                    {isBusy ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Check className="h-4 w-4" />
                    )}
                    Прийняти
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Create group modal */}
      {showCreate && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm"
          onClick={() => !creating && setShowCreate(false)}
        >
          <div
            className="w-full max-w-lg rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="text-lg font-bold text-white">Нова приватна група</h2>
              <button
                type="button"
                onClick={() => setShowCreate(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-800 hover:text-white"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {createError && (
              <div className="mb-4 flex items-start gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-sm text-rose-300">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>{createError}</span>
              </div>
            )}

            <form onSubmit={handleCreateGroup} className="space-y-4">
              {/* Avatar upload */}
              <div className="flex items-center gap-4">
                <GroupAvatar avatarUrl={avatarUrl || null} name={name || 'Група'} />
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800">
                    {uploadingAvatar ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <ImagePlus className="h-3.5 w-3.5 text-indigo-400" />
                    )}
                    {avatarUrl ? 'Змінити фото' : 'Завантажити фото'}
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
                      className="rounded-xl px-2.5 py-2 text-xs text-slate-400 hover:bg-slate-800 hover:text-rose-300"
                    >
                      Прибрати
                    </button>
                  )}
                </div>
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  Назва групи *
                </label>
                <input
                  type="text"
                  required
                  minLength={2}
                  maxLength={120}
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Наприклад: Київські настілки"
                  className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <div>
                <label className="mb-1.5 block text-sm font-medium text-slate-300">
                  Опис
                </label>
                <textarea
                  rows={3}
                  maxLength={2000}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Про що ваша спільнота, як часто збираєтесь..."
                  className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                />
              </div>

              <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                <input
                  type="checkbox"
                  checked={allowMemberEvents}
                  onChange={(e) => setAllowMemberEvents(e.target.checked)}
                  className="mt-0.5 h-4 w-4 rounded border-slate-600 bg-slate-900 text-indigo-600 focus:ring-indigo-500"
                />
                <div>
                  <span className="block text-sm font-medium text-slate-200">
                    Дозволити учасникам створювати івенти
                  </span>
                  <span className="block text-xs text-slate-400">
                    Якщо вимкнено, івенти групи зможуть створювати лише власник та адміністратори.
                  </span>
                </div>
              </label>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  disabled={creating}
                  className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800"
                >
                  Скасувати
                </button>
                <button
                  type="submit"
                  disabled={creating || uploadingAvatar}
                  className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                >
                  {creating && <Loader2 className="h-4 w-4 animate-spin" />}
                  Створити
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
