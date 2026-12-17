import {
  useCallback,
  useEffect,
  useState,
  type ChangeEvent,
  type SubmitEvent,
} from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Calendar,
  Check,
  Copy,
  Crown,
  ImagePlus,
  Link2,
  Loader2,
  LogOut,
  Mail,
  MapPin,
  Plus,
  Settings,
  Shield,
  Trash2,
  UserMinus,
  Users,
} from 'lucide-react';
import { groupsApi } from '../api/groups';
import { eventsApi } from '../api/events';
import { ApiError, uploadImage } from '../api/client';
import { useAuth } from '../context/AuthContext';
import { CATEGORY_MAP } from '../constants/categories';
import type {
  EventItem,
  GroupInviteStatus,
  GroupInviteWithDetails,
  GroupMember,
  GroupRole,
  GroupSummary,
} from '../types';
import { formatEventDateShort, resolveMediaUrl } from '../utils/geo';
import { UserAvatar } from '../components/common/UserAvatar';

type GroupTab = 'members' | 'events' | 'invites' | 'settings';

const ROLE_BADGE: Record<GroupRole, { label: string; className: string }> = {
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

const INVITE_STATUS_BADGE: Record<
  GroupInviteStatus,
  { label: string; className: string }
> = {
  pending: {
    label: 'Активне',
    className: 'border-emerald-500/30 bg-emerald-500/15 text-emerald-300',
  },
  accepted: {
    label: 'Прийнято',
    className: 'border-indigo-500/30 bg-indigo-500/15 text-indigo-300',
  },
  declined: {
    label: 'Відхилено',
    className: 'border-rose-500/30 bg-rose-500/15 text-rose-300',
  },
  revoked: {
    label: 'Відкликано',
    className: 'border-slate-700 bg-slate-800 text-slate-400',
  },
};

export function GroupDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [group, setGroup] = useState<GroupSummary | null>(null);
  const [members, setMembers] = useState<GroupMember[]>([]);
  const [events, setEvents] = useState<EventItem[]>([]);
  const [invites, setInvites] = useState<GroupInviteWithDetails[]>([]);

  const [tab, setTab] = useState<GroupTab>('members');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);

  // Member actions
  const [busyMemberId, setBusyMemberId] = useState<string | null>(null);
  const [leaving, setLeaving] = useState(false);

  // Invite link creation
  const [maxUses, setMaxUses] = useState<string>('');
  const [expiresInHours, setExpiresInHours] = useState<string>('168');
  const [creatingLink, setCreatingLink] = useState(false);
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Direct invite
  const [directIdentifier, setDirectIdentifier] = useState('');
  const [sendingDirect, setSendingDirect] = useState(false);
  const [revokingId, setRevokingId] = useState<string | null>(null);

  // Settings form
  const [editName, setEditName] = useState('');
  const [editDescription, setEditDescription] = useState('');
  const [editAvatarUrl, setEditAvatarUrl] = useState('');
  const [editAllowMemberEvents, setEditAllowMemberEvents] = useState(true);
  const [uploadingAvatar, setUploadingAvatar] = useState(false);
  const [savingSettings, setSavingSettings] = useState(false);
  const [deletingGroup, setDeletingGroup] = useState(false);

  const loadGroup = useCallback(async () => {
    if (!id) return;
    setError(null);
    try {
      const [groupData, membersData, groupEvents] = await Promise.all([
        groupsApi.getById(id),
        groupsApi.getMembers(id),
        eventsApi.findEvents({ visibility: 'groups', groupId: id }),
      ]);
      setGroup(groupData);
      setMembers(membersData);
      setEvents(groupEvents);

      setEditName(groupData.name);
      setEditDescription(groupData.description ?? '');
      setEditAvatarUrl(groupData.avatarUrl ?? '');
      setEditAllowMemberEvents(groupData.allowMemberEvents);

      if (groupData.myRole === 'owner' || groupData.myRole === 'admin') {
        const groupInvites = await groupsApi.getInvites(id);
        setInvites(groupInvites);
      }
    } catch (err) {
      if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
        setError('Групу не знайдено або у вас немає доступу до неї.');
      } else {
        setError('Не вдалося завантажити дані групи.');
      }
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    void loadGroup();
  }, [loadGroup]);

  const showToast = (msg: string) => {
    setActionSuccess(msg);
    setTimeout(() => setActionSuccess((prev) => (prev === msg ? null : prev)), 3500);
  };

  if (loading) {
    return (
      <div className="flex min-h-[60vh] items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-indigo-400" />
      </div>
    );
  }

  if (error || !group) {
    return (
      <div className="mx-auto max-w-2xl px-4 py-16 text-center">
        <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
        <p className="mt-3 text-base text-slate-200">
          {error ?? 'Групу не знайдено.'}
        </p>
        <Link
          to="/groups"
          className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
        >
          <ArrowLeft className="h-4 w-4" />
          До списку груп
        </Link>
      </div>
    );
  }

  const isOwner = group.myRole === 'owner';
  const isAdminOrOwner = group.myRole === 'owner' || group.myRole === 'admin';
  const canCreateEvent = isAdminOrOwner || group.allowMemberEvents;
  const roleInfo = ROLE_BADGE[group.myRole];
  const groupAvatarSrc = resolveMediaUrl(group.avatarUrl);

  const handleRoleChange = async (
    targetUserId: string,
    nextRole: 'admin' | 'member',
  ) => {
    setBusyMemberId(targetUserId);
    setActionError(null);
    try {
      await groupsApi.updateMemberRole(group.id, targetUserId, nextRole);
      setMembers((prev) =>
        prev.map((m) =>
          m.userId === targetUserId ? { ...m, role: nextRole } : m,
        ),
      );
      showToast('Роль учасника оновлено.');
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Не вдалося змінити роль.',
      );
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleRemoveMember = async (member: GroupMember) => {
    if (!window.confirm(`Видалити ${member.user.username} із групи?`)) return;
    setBusyMemberId(member.userId);
    setActionError(null);
    try {
      await groupsApi.removeMember(group.id, member.userId);
      setMembers((prev) => prev.filter((m) => m.userId !== member.userId));
      setGroup((prev) =>
        prev ? { ...prev, memberCount: Math.max(1, prev.memberCount - 1) } : prev,
      );
      showToast(`${member.user.username} видалено з групи.`);
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Не вдалося видалити учасника.',
      );
    } finally {
      setBusyMemberId(null);
    }
  };

  const handleLeaveGroup = async () => {
    if (!window.confirm(`Покинути групу «${group.name}»?`)) return;
    setLeaving(true);
    setActionError(null);
    try {
      await groupsApi.leave(group.id);
      navigate('/groups', { replace: true });
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Не вдалося покинути групу.',
      );
      setLeaving(false);
    }
  };

  const handleCreateInviteLink = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setCreatingLink(true);
    setActionError(null);
    try {
      await groupsApi.createInviteLink(group.id, {
        maxUses: maxUses ? Number(maxUses) : undefined,
        expiresInHours: expiresInHours ? Number(expiresInHours) : undefined,
      });
      const updated = await groupsApi.getInvites(group.id);
      setInvites(updated);
      setMaxUses('');
      showToast('Посилання-запрошення створено.');
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося створити посилання.',
      );
    } finally {
      setCreatingLink(false);
    }
  };

  const handleCopyInvite = async (code: string) => {
    const url = `${window.location.origin}/invite/${code}`;
    try {
      await navigator.clipboard.writeText(url);
      setCopiedCode(code);
      setTimeout(() => setCopiedCode((prev) => (prev === code ? null : prev)), 2500);
    } catch {
      window.prompt('Скопіюйте посилання-запрошення:', url);
    }
  };

  const handleDirectInvite = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (!directIdentifier.trim()) return;
    setSendingDirect(true);
    setActionError(null);
    try {
      await groupsApi.createDirectInvite(group.id, directIdentifier.trim());
      setDirectIdentifier('');
      const updated = await groupsApi.getInvites(group.id);
      setInvites(updated);
      showToast('Запрошення надіслано користувачу.');
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося надіслати запрошення.',
      );
    } finally {
      setSendingDirect(false);
    }
  };

  const handleRevokeInvite = async (inviteId: string) => {
    setRevokingId(inviteId);
    setActionError(null);
    try {
      await groupsApi.revokeInvite(group.id, inviteId);
      setInvites((prev) =>
        prev.map((item) =>
          item.invite.id === inviteId
            ? { ...item, invite: { ...item.invite, status: 'revoked' } }
            : item,
        ),
      );
      showToast('Запрошення відкликано.');
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося відкликати запрошення.',
      );
    } finally {
      setRevokingId(null);
    }
  };

  const handleAvatarUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingAvatar(true);
    setActionError(null);
    try {
      const uploaded = await uploadImage(file, 'groups');
      setEditAvatarUrl(uploaded.url);
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося завантажити фото групи.',
      );
    } finally {
      setUploadingAvatar(false);
      e.target.value = '';
    }
  };

  const handleSaveSettings = async (e: SubmitEvent<HTMLFormElement>) => {
    e.preventDefault();
    setSavingSettings(true);
    setActionError(null);
    try {
      const updated = await groupsApi.update(group.id, {
        name: editName.trim(),
        description: editDescription.trim(),
        avatarUrl: editAvatarUrl,
        allowMemberEvents: editAllowMemberEvents,
      });
      setGroup((prev) =>
        prev
          ? {
              ...prev,
              ...updated,
              myRole: prev.myRole,
              memberCount: prev.memberCount,
            }
          : prev,
      );
      showToast('Налаштування групи збережено.');
    } catch (err) {
      setActionError(
        err instanceof ApiError
          ? err.message
          : 'Не вдалося оновити налаштування.',
      );
    } finally {
      setSavingSettings(false);
    }
  };

  const handleDeleteGroup = async () => {
    if (
      !window.confirm(
        `Видалити групу «${group.name}» назавжди? Усі пов’язані запрошення та учасники будуть видалені.`,
      )
    ) {
      return;
    }
    setDeletingGroup(true);
    setActionError(null);
    try {
      await groupsApi.delete(group.id);
      navigate('/groups', { replace: true });
    } catch (err) {
      setActionError(
        err instanceof ApiError ? err.message : 'Не вдалося видалити групу.',
      );
      setDeletingGroup(false);
    }
  };

  return (
    <div className="mx-auto max-w-5xl px-4 py-8">
      <Link
        to="/groups"
        className="mb-5 inline-flex items-center gap-1.5 text-sm text-slate-400 transition hover:text-white"
      >
        <ArrowLeft className="h-4 w-4" />
        Мої групи
      </Link>

      {/* Group header card */}
      <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6">
        <div className="flex flex-col gap-5 sm:flex-row sm:items-start sm:justify-between">
          <div className="flex items-start gap-4">
            {groupAvatarSrc ? (
              <img
                src={groupAvatarSrc}
                alt={group.name}
                className="h-16 w-16 shrink-0 rounded-2xl border border-slate-700 object-cover sm:h-20 sm:w-20"
              />
            ) : (
              <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300 sm:h-20 sm:w-20">
                <Users className="h-8 w-8" />
              </div>
            )}

            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold text-white">{group.name}</h1>
                <span
                  className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${roleInfo.className}`}
                >
                  {group.myRole === 'owner' && <Crown className="h-3 w-3" />}
                  {group.myRole === 'admin' && <Shield className="h-3 w-3" />}
                  {roleInfo.label}
                </span>
              </div>

              {group.description && (
                <p className="mt-2 whitespace-pre-line text-sm text-slate-300">
                  {group.description}
                </p>
              )}

              <div className="mt-3 flex flex-wrap items-center gap-4 text-xs text-slate-400">
                <span className="inline-flex items-center gap-1.5">
                  <Users className="h-3.5 w-3.5 text-indigo-400" />
                  {group.memberCount}{' '}
                  {group.memberCount === 1 ? 'учасник' : 'учасників'}
                </span>
                <span>
                  {group.allowMemberEvents
                    ? 'Учасники можуть створювати івенти'
                    : 'Івенти створюють лише адміни'}
                </span>
              </div>
            </div>
          </div>

          <div className="flex shrink-0 flex-wrap items-center gap-2">
            {canCreateEvent && (
              <Link
                to={`/events/new?groupId=${group.id}`}
                className="inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-3.5 py-2 text-sm font-semibold text-white transition hover:bg-indigo-500"
              >
                <Plus className="h-4 w-4" />
                Івент групи
              </Link>
            )}
            {!isOwner && (
              <button
                type="button"
                disabled={leaving}
                onClick={handleLeaveGroup}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 px-3.5 py-2 text-sm font-medium text-slate-300 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
              >
                {leaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogOut className="h-4 w-4" />
                )}
                Покинути
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Feedback alerts */}
      {actionError && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3.5 text-sm text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{actionError}</span>
        </div>
      )}
      {actionSuccess && (
        <div className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 p-3.5 text-sm text-emerald-300">
          <Check className="h-4 w-4 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Tabs */}
      <div className="mt-6 flex flex-wrap gap-2 border-b border-slate-800 pb-3">
        <button
          type="button"
          onClick={() => setTab('members')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
            tab === 'members'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Users className="h-4 w-4" />
          Учасники ({members.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('events')}
          className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
            tab === 'events'
              ? 'bg-indigo-600 text-white'
              : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
          }`}
        >
          <Calendar className="h-4 w-4" />
          Івенти ({events.length})
        </button>

        {isAdminOrOwner && (
          <>
            <button
              type="button"
              onClick={() => setTab('invites')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
                tab === 'invites'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Link2 className="h-4 w-4" />
              Запрошення ({invites.length})
            </button>

            <button
              type="button"
              onClick={() => setTab('settings')}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-medium transition ${
                tab === 'settings'
                  ? 'bg-indigo-600 text-white'
                  : 'bg-slate-900 text-slate-400 hover:bg-slate-800 hover:text-white'
              }`}
            >
              <Settings className="h-4 w-4" />
              Налаштування
            </button>
          </>
        )}
      </div>

      {/* Tab content */}
      <div className="mt-6">
        {tab === 'members' && (
          <div className="space-y-2.5">
            {members.map((member) => {
              const badge = ROLE_BADGE[member.role];
              const isSelf = member.userId === user?.id;
              const canChangeRole = isOwner && !isSelf && member.role !== 'owner';
              const canRemove =
                !isSelf &&
                member.role !== 'owner' &&
                (isOwner || (group.myRole === 'admin' && member.role === 'member'));
              const isBusy = busyMemberId === member.userId;

              return (
                <div
                  key={member.id}
                  className="flex flex-col justify-between gap-3 rounded-2xl border border-slate-800 bg-slate-900/60 p-4 sm:flex-row sm:items-center"
                >
                  <div className="flex items-center gap-3">
                    <UserAvatar
                      avatarUrl={member.user.avatarUrl}
                      username={member.user.username}
                      size="md"
                    />
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-white">
                          {member.user.username}
                        </span>
                        {isSelf && (
                          <span className="text-xs text-slate-500">(ви)</span>
                        )}
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                        >
                          {member.role === 'owner' && <Crown className="h-3 w-3" />}
                          {member.role === 'admin' && <Shield className="h-3 w-3" />}
                          {badge.label}
                        </span>
                      </div>
                      {member.user.bio && (
                        <p className="mt-0.5 line-clamp-1 text-xs text-slate-400">
                          {member.user.bio}
                        </p>
                      )}
                    </div>
                  </div>

                  {(canChangeRole || canRemove) && (
                    <div className="flex shrink-0 items-center gap-2">
                      {canChangeRole && (
                        <select
                          aria-label="Роль учасника"
                          disabled={isBusy}
                          value={member.role}
                          onChange={(e) =>
                            handleRoleChange(
                              member.userId,
                              e.target.value as 'admin' | 'member',
                            )
                          }
                          className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-1.5 text-xs font-medium text-slate-200 outline-none focus:border-indigo-500 disabled:opacity-50"
                        >
                          <option value="member">Учасник</option>
                          <option value="admin">Адмін</option>
                        </select>
                      )}
                      {canRemove && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleRemoveMember(member)}
                          title="Видалити учасника"
                          className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                        >
                          {isBusy ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <UserMinus className="h-3.5 w-3.5" />
                          )}
                          Видалити
                        </button>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {tab === 'events' && (
          <div>
            {events.length === 0 ? (
              <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-10 text-center">
                <Calendar className="mx-auto h-9 w-9 text-slate-600" />
                <p className="mt-3 text-base font-semibold text-white">
                  У групі ще немає івентів
                </p>
                <p className="mt-1 text-sm text-slate-400">
                  Групові івенти бачать на карті лише учасники цієї спільноти.
                </p>
                {canCreateEvent && (
                  <Link
                    to={`/events/new?groupId=${group.id}`}
                    className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-indigo-600 px-4 py-2 text-sm font-medium text-white hover:bg-indigo-500"
                  >
                    <Plus className="h-4 w-4" />
                    Створити перший івент
                  </Link>
                )}
              </div>
            ) : (
              <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                {events.map((ev) => {
                  const cat = CATEGORY_MAP[ev.category] ?? CATEGORY_MAP.other;
                  return (
                    <Link
                      key={ev.id}
                      to={`/events/${ev.id}`}
                      className="group flex flex-col justify-between rounded-2xl border border-slate-800 bg-slate-900/60 p-4 transition hover:border-indigo-500/50 hover:bg-slate-900"
                    >
                      <div>
                        <span
                          className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium ${cat.badgeClass}`}
                        >
                          {cat.emoji} {cat.label}
                        </span>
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
                })}
              </div>
            )}
          </div>
        )}

        {tab === 'invites' && isAdminOrOwner && (
          <div className="space-y-6">
            <div className="grid gap-6 lg:grid-cols-2">
              {/* Create invite link */}
              <form
                onSubmit={handleCreateInviteLink}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <div className="flex items-center gap-2 text-base font-bold text-white">
                  <Link2 className="h-4 w-4 text-indigo-400" />
                  Посилання-запрошення
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Поділіться посиланням, щоб друзі могли швидко приєднатися до групи.
                </p>

                <div className="mt-4 grid grid-cols-2 gap-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Термін дії
                    </label>
                    <select
                      value={expiresInHours}
                      onChange={(e) => setExpiresInHours(e.target.value)}
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white outline-none focus:border-indigo-500"
                    >
                      <option value="24">24 години</option>
                      <option value="168">7 днів</option>
                      <option value="720">30 днів</option>
                      <option value="">Безстроково</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block text-xs font-medium text-slate-300">
                      Ліміт використань
                    </label>
                    <input
                      type="number"
                      min={1}
                      max={1000}
                      value={maxUses}
                      onChange={(e) => setMaxUses(e.target.value)}
                      placeholder="Без ліміту"
                      className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={creatingLink}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                >
                  {creatingLink ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Plus className="h-4 w-4" />
                  )}
                  Згенерувати посилання
                </button>
              </form>

              {/* Direct invite */}
              <form
                onSubmit={handleDirectInvite}
                className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5"
              >
                <div className="flex items-center gap-2 text-base font-bold text-white">
                  <Mail className="h-4 w-4 text-indigo-400" />
                  Пряме запрошення
                </div>
                <p className="mt-1 text-xs text-slate-400">
                  Запросіть користувача SquadUp напряму за його username або email.
                </p>

                <div className="mt-4">
                  <label className="mb-1 block text-xs font-medium text-slate-300">
                    Username або Email
                  </label>
                  <input
                    type="text"
                    required
                    minLength={2}
                    maxLength={120}
                    value={directIdentifier}
                    onChange={(e) => setDirectIdentifier(e.target.value)}
                    placeholder="oleksandr_k або user@example.com"
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none focus:border-indigo-500"
                  />
                </div>

                <button
                  type="submit"
                  disabled={sendingDirect || !directIdentifier.trim()}
                  className="mt-4 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-indigo-600 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                >
                  {sendingDirect ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Mail className="h-4 w-4" />
                  )}
                  Надіслати запрошення
                </button>
              </form>
            </div>

            {/* Invites list */}
            <div className="rounded-2xl border border-slate-800 bg-slate-900/60 p-5">
              <h2 className="text-base font-bold text-white">
                Усі запрошення ({invites.length})
              </h2>

              {invites.length === 0 ? (
                <p className="mt-3 text-sm text-slate-400">
                  Запрошень ще не створювалось.
                </p>
              ) : (
                <div className="mt-4 space-y-2.5">
                  {invites.map(({ invite, invitedUser, createdBy }) => {
                    const statusBadge = INVITE_STATUS_BADGE[invite.status];
                    const isLink = Boolean(invite.code);
                    const isExpired = invite.expiresAt
                      ? new Date(invite.expiresAt) < new Date()
                      : false;
                    const isPending = invite.status === 'pending' && !isExpired;

                    return (
                      <div
                        key={invite.id}
                        className="flex flex-col justify-between gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5 sm:flex-row sm:items-center"
                      >
                        <div className="min-w-0 space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            {isLink ? (
                              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                                <Link2 className="h-3.5 w-3.5 text-indigo-400" />
                                <code className="rounded bg-slate-900 px-1.5 py-0.5 text-xs text-indigo-300">
                                  /invite/{invite.code}
                                </code>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-white">
                                <Mail className="h-3.5 w-3.5 text-indigo-400" />
                                {invitedUser?.username ?? 'Користувач'}
                              </span>
                            )}

                            <span
                              className={`rounded-full border px-2 py-0.5 text-[11px] font-medium ${
                                isExpired && invite.status === 'pending'
                                  ? 'border-amber-500/30 bg-amber-500/15 text-amber-300'
                                  : statusBadge.className
                              }`}
                            >
                              {isExpired && invite.status === 'pending'
                                ? 'Прострочено'
                                : statusBadge.label}
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center gap-3 text-xs text-slate-400">
                            <span>Створив: {createdBy.username}</span>
                            {isLink && (
                              <span>
                                Використано: {invite.usesCount}
                                {invite.maxUses ? ` / ${invite.maxUses}` : ''}
                              </span>
                            )}
                            {invite.expiresAt && (
                              <span>
                                До {formatEventDateShort(invite.expiresAt)}
                              </span>
                            )}
                          </div>
                        </div>

                        <div className="flex shrink-0 items-center gap-2">
                          {isLink && invite.code && isPending && (
                            <button
                              type="button"
                              onClick={() => handleCopyInvite(invite.code!)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-900 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:text-white"
                            >
                              {copiedCode === invite.code ? (
                                <>
                                  <Check className="h-3.5 w-3.5 text-emerald-400" />
                                  Скопійовано
                                </>
                              ) : (
                                <>
                                  <Copy className="h-3.5 w-3.5" />
                                  Копіювати
                                </>
                              )}
                            </button>
                          )}

                          {invite.status === 'pending' && (
                            <button
                              type="button"
                              disabled={revokingId === invite.id}
                              onClick={() => handleRevokeInvite(invite.id)}
                              className="inline-flex items-center gap-1 rounded-xl border border-slate-700 px-2.5 py-1.5 text-xs font-medium text-slate-400 transition hover:border-rose-500/40 hover:bg-rose-500/10 hover:text-rose-300 disabled:opacity-50"
                            >
                              {revokingId === invite.id ? (
                                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                              ) : (
                                <Trash2 className="h-3.5 w-3.5" />
                              )}
                              Відкликати
                            </button>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'settings' && isAdminOrOwner && (
          <div className="space-y-6">
            <form
              onSubmit={handleSaveSettings}
              className="rounded-2xl border border-slate-800 bg-slate-900/60 p-6"
            >
              <h2 className="text-lg font-bold text-white">
                Редагування групи
              </h2>

              <div className="mt-5 space-y-4">
                <div className="flex items-center gap-4">
                  {resolveMediaUrl(editAvatarUrl) ? (
                    <img
                      src={resolveMediaUrl(editAvatarUrl)!}
                      alt={editName}
                      className="h-16 w-16 rounded-2xl border border-slate-700 object-cover"
                    />
                  ) : (
                    <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-indigo-500/30 bg-indigo-500/15 text-indigo-300">
                      <Users className="h-7 w-7" />
                    </div>
                  )}

                  <div className="flex flex-wrap items-center gap-2">
                    <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-950 px-3.5 py-2 text-xs font-medium text-slate-200 transition hover:border-indigo-500/50 hover:bg-slate-800">
                      {uploadingAvatar ? (
                        <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ImagePlus className="h-3.5 w-3.5 text-indigo-400" />
                      )}
                      {editAvatarUrl ? 'Змінити фото' : 'Завантажити фото'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleAvatarUpload}
                        disabled={uploadingAvatar}
                        className="hidden"
                      />
                    </label>
                    {editAvatarUrl && (
                      <button
                        type="button"
                        onClick={() => setEditAvatarUrl('')}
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
                    value={editName}
                    onChange={(e) => setEditName(e.target.value)}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <div>
                  <label className="mb-1.5 block text-sm font-medium text-slate-300">
                    Опис
                  </label>
                  <textarea
                    rows={3}
                    maxLength={2000}
                    value={editDescription}
                    onChange={(e) => setEditDescription(e.target.value)}
                    className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950/80 px-3.5 py-2.5 text-sm text-white outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/20"
                  />
                </div>

                <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/60 p-3.5">
                  <input
                    type="checkbox"
                    checked={editAllowMemberEvents}
                    onChange={(e) => setEditAllowMemberEvents(e.target.checked)}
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

                <div className="pt-2">
                  <button
                    type="submit"
                    disabled={savingSettings || uploadingAvatar}
                    className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-indigo-500 disabled:opacity-60"
                  >
                    {savingSettings && <Loader2 className="h-4 w-4 animate-spin" />}
                    Зберегти зміни
                  </button>
                </div>
              </div>
            </form>

            {isOwner && (
              <div className="rounded-2xl border border-rose-500/30 bg-rose-500/5 p-6">
                <h3 className="text-base font-bold text-rose-300">
                  Небезпечна зона
                </h3>
                <p className="mt-1 text-sm text-slate-400">
                  Видалення групи незворотне. Усі учасники та активні запрошення будуть видалені.
                </p>
                <button
                  type="button"
                  disabled={deletingGroup}
                  onClick={handleDeleteGroup}
                  className="mt-4 inline-flex items-center gap-2 rounded-xl border border-rose-500/40 bg-rose-500/15 px-4 py-2 text-sm font-semibold text-rose-300 transition hover:bg-rose-500/25 disabled:opacity-50"
                >
                  {deletingGroup ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Trash2 className="h-4 w-4" />
                  )}
                  Видалити групу
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
