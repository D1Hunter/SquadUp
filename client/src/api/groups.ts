import type {
  CreateGroupPayload,
  DirectInviteForUser,
  GroupInvite,
  GroupInviteWithDetails,
  GroupMember,
  GroupSummary,
  InviteCodePreview,
  UpdateGroupPayload,
} from '../types';
import { apiRequest } from './client';

export const groupsApi = {
  getMyGroups: () => apiRequest<GroupSummary[]>('/groups'),

  getById: (id: string) => apiRequest<GroupSummary>(`/groups/${id}`),

  create: (payload: CreateGroupPayload) =>
    apiRequest<GroupSummary>('/groups', {
      method: 'POST',
      body: payload,
    }),

  update: (id: string, payload: UpdateGroupPayload) =>
    apiRequest<GroupSummary>(`/groups/${id}`, {
      method: 'PATCH',
      body: payload,
    }),

  delete: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/groups/${id}`, {
      method: 'DELETE',
    }),

  getMembers: (id: string) => apiRequest<GroupMember[]>(`/groups/${id}/members`),

  updateMemberRole: (id: string, userId: string, role: 'admin' | 'member') =>
    apiRequest<GroupMember>(`/groups/${id}/members/${userId}/role`, {
      method: 'PATCH',
      body: { role },
    }),

  removeMember: (id: string, userId: string) =>
    apiRequest<{ removed: boolean }>(`/groups/${id}/members/${userId}`, {
      method: 'DELETE',
    }),

  leave: (id: string) =>
    apiRequest<{ removed: boolean }>(`/groups/${id}/leave`, {
      method: 'POST',
    }),

  getInvites: (id: string) =>
    apiRequest<GroupInviteWithDetails[]>(`/groups/${id}/invites`),

  createInviteLink: (
    id: string,
    payload: { maxUses?: number; expiresInHours?: number } = {},
  ) =>
    apiRequest<GroupInvite>(`/groups/${id}/invites/link`, {
      method: 'POST',
      body: payload,
    }),

  createDirectInvite: (id: string, identifier: string) =>
    apiRequest<GroupInvite>(`/groups/${id}/invites/direct`, {
      method: 'POST',
      body: { identifier },
    }),

  revokeInvite: (id: string, inviteId: string) =>
    apiRequest<GroupInvite>(`/groups/${id}/invites/${inviteId}`, {
      method: 'DELETE',
    }),

  getMyDirectInvites: () =>
    apiRequest<DirectInviteForUser[]>('/groups/invites/me'),

  acceptDirectInvite: (inviteId: string) =>
    apiRequest<GroupSummary>(`/groups/invites/${inviteId}/accept`, {
      method: 'POST',
    }),

  declineDirectInvite: (inviteId: string) =>
    apiRequest<{ status: string }>(`/groups/invites/${inviteId}/decline`, {
      method: 'POST',
    }),

  previewInviteByCode: (code: string) =>
    apiRequest<InviteCodePreview>(`/groups/invites/code/${encodeURIComponent(code)}`),

  joinByInviteCode: (code: string) =>
    apiRequest<GroupSummary>(`/groups/invites/code/${encodeURIComponent(code)}/join`, {
      method: 'POST',
    }),
};
