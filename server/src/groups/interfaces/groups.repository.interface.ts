import {
  CreateGroup,
  Group,
  GroupInvite,
  GroupMember,
} from '../../database/schema';

export const GROUPS_REPOSITORY = Symbol('GROUPS_REPOSITORY');

export type GroupRole = GroupMember['role'];
export type GroupInviteStatus = GroupInvite['status'];

export interface UserGroupSummary {
  group: Group;
  myRole: GroupRole;
  memberCount: number;
}

export interface GroupMemberWithUser {
  id: string;
  groupId: string;
  userId: string;
  role: GroupRole;
  joinedAt: Date;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    bio: string | null;
  };
}

export interface GroupInviteWithDetails {
  invite: GroupInvite;
  invitedUser: {
    id: string;
    username: string;
    avatarUrl: string | null;
  } | null;
  createdBy: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}

export interface DirectInviteForUser {
  invite: GroupInvite;
  group: {
    id: string;
    name: string;
    description: string | null;
    avatarUrl: string | null;
  };
  invitedBy: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}

export interface CreateGroupInviteInput {
  groupId: string;
  createdById: string;
  code?: string | null;
  invitedUserId?: string | null;
  maxUses?: number | null;
  expiresAt?: Date | null;
}

export interface IGroupsRepository {
  createGroup(data: CreateGroup): Promise<Group>;
  findGroupById(id: string): Promise<Group | null>;
  findUserGroups(userId: string): Promise<UserGroupSummary[]>;
  updateGroup(id: string, data: Partial<CreateGroup>): Promise<Group | null>;
  deleteGroup(id: string): Promise<void>;

  addMember(groupId: string, userId: string, role: GroupRole): Promise<GroupMember>;
  findMember(groupId: string, userId: string): Promise<GroupMember | null>;
  findMembersWithUsers(groupId: string): Promise<GroupMemberWithUser[]>;
  updateMemberRole(
    groupId: string,
    userId: string,
    role: GroupRole,
  ): Promise<GroupMember | null>;
  removeMember(groupId: string, userId: string): Promise<void>;
  getUserGroupIds(userId: string): Promise<string[]>;
  countMembers(groupId: string): Promise<number>;

  createInvite(data: CreateGroupInviteInput): Promise<GroupInvite>;
  findInviteById(id: string): Promise<GroupInvite | null>;
  findInviteByCode(code: string): Promise<GroupInvite | null>;
  findGroupInvites(groupId: string): Promise<GroupInviteWithDetails[]>;
  findPendingDirectInvite(
    groupId: string,
    invitedUserId: string,
  ): Promise<GroupInvite | null>;
  findPendingDirectInvitesForUser(userId: string): Promise<DirectInviteForUser[]>;
  updateInviteStatus(
    id: string,
    status: GroupInviteStatus,
  ): Promise<GroupInvite | null>;
  incrementInviteUses(id: string): Promise<GroupInvite | null>;
}
