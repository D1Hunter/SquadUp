import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq, inArray, sql } from 'drizzle-orm';
import { alias } from 'drizzle-orm/pg-core';
import { NeonDatabase } from 'drizzle-orm/neon-serverless';
import { DRIZZLE } from '../database/database.module';
import * as schema from '../database/schema';
import {
  CreateGroup,
  Group,
  GroupInvite,
  GroupMember,
} from '../database/schema';
import {
  CreateGroupInviteInput,
  DirectInviteForUser,
  GroupInviteStatus,
  GroupInviteWithDetails,
  GroupMemberWithUser,
  GroupRole,
  IGroupsRepository,
  UserGroupSummary,
} from './interfaces/groups.repository.interface';

@Injectable()
export class GroupsRepository implements IGroupsRepository {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: NeonDatabase,
  ) {}

  async createGroup(data: CreateGroup): Promise<Group> {
    const [created] = await this.db
      .insert(schema.groups)
      .values(data)
      .returning();
    return created;
  }

  async findGroupById(id: string): Promise<Group | null> {
    const [group] = await this.db
      .select()
      .from(schema.groups)
      .where(eq(schema.groups.id, id));
    return group ?? null;
  }

  async findUserGroups(userId: string): Promise<UserGroupSummary[]> {
    const memberships = await this.db
      .select({
        group: schema.groups,
        myRole: schema.groupMembers.role,
      })
      .from(schema.groupMembers)
      .innerJoin(
        schema.groups,
        eq(schema.groupMembers.groupId, schema.groups.id),
      )
      .where(eq(schema.groupMembers.userId, userId))
      .orderBy(desc(schema.groups.createdAt));

    if (memberships.length === 0) {
      return [];
    }

    const groupIds = memberships.map((m) => m.group.id);
    const counts = await this.db
      .select({
        groupId: schema.groupMembers.groupId,
        total: count(),
      })
      .from(schema.groupMembers)
      .where(inArray(schema.groupMembers.groupId, groupIds))
      .groupBy(schema.groupMembers.groupId);

    const countMap = new Map(counts.map((c) => [c.groupId, Number(c.total)]));

    return memberships.map((m) => ({
      group: m.group,
      myRole: m.myRole,
      memberCount: countMap.get(m.group.id) ?? 1,
    }));
  }

  async updateGroup(
    id: string,
    data: Partial<CreateGroup>,
  ): Promise<Group | null> {
    const [updated] = await this.db
      .update(schema.groups)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(schema.groups.id, id))
      .returning();
    return updated ?? null;
  }

  async deleteGroup(id: string): Promise<void> {
    await this.db.delete(schema.groups).where(eq(schema.groups.id, id));
  }

  async addMember(
    groupId: string,
    userId: string,
    role: GroupRole,
  ): Promise<GroupMember> {
    const [member] = await this.db
      .insert(schema.groupMembers)
      .values({ groupId, userId, role })
      .returning();
    return member;
  }

  async findMember(
    groupId: string,
    userId: string,
  ): Promise<GroupMember | null> {
    const [member] = await this.db
      .select()
      .from(schema.groupMembers)
      .where(
        and(
          eq(schema.groupMembers.groupId, groupId),
          eq(schema.groupMembers.userId, userId),
        ),
      );
    return member ?? null;
  }

  async findMembersWithUsers(groupId: string): Promise<GroupMemberWithUser[]> {
    const rows = await this.db
      .select({
        id: schema.groupMembers.id,
        groupId: schema.groupMembers.groupId,
        userId: schema.groupMembers.userId,
        role: schema.groupMembers.role,
        joinedAt: schema.groupMembers.joinedAt,
        user: {
          id: schema.users.id,
          username: schema.users.username,
          avatarUrl: schema.users.avatarUrl,
          bio: schema.users.bio,
        },
      })
      .from(schema.groupMembers)
      .innerJoin(schema.users, eq(schema.groupMembers.userId, schema.users.id))
      .where(eq(schema.groupMembers.groupId, groupId))
      .orderBy(schema.groupMembers.joinedAt);

    return rows;
  }

  async updateMemberRole(
    groupId: string,
    userId: string,
    role: GroupRole,
  ): Promise<GroupMember | null> {
    const [updated] = await this.db
      .update(schema.groupMembers)
      .set({ role })
      .where(
        and(
          eq(schema.groupMembers.groupId, groupId),
          eq(schema.groupMembers.userId, userId),
        ),
      )
      .returning();
    return updated ?? null;
  }

  async removeMember(groupId: string, userId: string): Promise<void> {
    await this.db
      .delete(schema.groupMembers)
      .where(
        and(
          eq(schema.groupMembers.groupId, groupId),
          eq(schema.groupMembers.userId, userId),
        ),
      );
  }

  async getUserGroupIds(userId: string): Promise<string[]> {
    const rows = await this.db
      .select({ groupId: schema.groupMembers.groupId })
      .from(schema.groupMembers)
      .where(eq(schema.groupMembers.userId, userId));
    return rows.map((r) => r.groupId);
  }

  async countMembers(groupId: string): Promise<number> {
    const [res] = await this.db
      .select({ value: count() })
      .from(schema.groupMembers)
      .where(eq(schema.groupMembers.groupId, groupId));
    return Number(res?.value ?? 0);
  }

  async createInvite(data: CreateGroupInviteInput): Promise<GroupInvite> {
    const [invite] = await this.db
      .insert(schema.groupInvites)
      .values({
        groupId: data.groupId,
        createdById: data.createdById,
        code: data.code ?? null,
        invitedUserId: data.invitedUserId ?? null,
        maxUses: data.maxUses ?? null,
        expiresAt: data.expiresAt ?? null,
      })
      .returning();
    return invite;
  }

  async findInviteById(id: string): Promise<GroupInvite | null> {
    const [invite] = await this.db
      .select()
      .from(schema.groupInvites)
      .where(eq(schema.groupInvites.id, id));
    return invite ?? null;
  }

  async findInviteByCode(code: string): Promise<GroupInvite | null> {
    const [invite] = await this.db
      .select()
      .from(schema.groupInvites)
      .where(eq(schema.groupInvites.code, code));
    return invite ?? null;
  }

  async findGroupInvites(groupId: string): Promise<GroupInviteWithDetails[]> {
    const invitedUsers = alias(schema.users, 'invited_users');
    const creatorUsers = alias(schema.users, 'creator_users');

    const rows = await this.db
      .select({
        invite: schema.groupInvites,
        invitedUser: {
          id: invitedUsers.id,
          username: invitedUsers.username,
          avatarUrl: invitedUsers.avatarUrl,
        },
        createdBy: {
          id: creatorUsers.id,
          username: creatorUsers.username,
          avatarUrl: creatorUsers.avatarUrl,
        },
      })
      .from(schema.groupInvites)
      .innerJoin(
        creatorUsers,
        eq(schema.groupInvites.createdById, creatorUsers.id),
      )
      .leftJoin(
        invitedUsers,
        eq(schema.groupInvites.invitedUserId, invitedUsers.id),
      )
      .where(eq(schema.groupInvites.groupId, groupId))
      .orderBy(desc(schema.groupInvites.createdAt));

    return rows.map((row) => ({
      invite: row.invite,
      invitedUser: row.invitedUser?.id ? row.invitedUser : null,
      createdBy: row.createdBy,
    }));
  }

  async findPendingDirectInvite(
    groupId: string,
    invitedUserId: string,
  ): Promise<GroupInvite | null> {
    const [invite] = await this.db
      .select()
      .from(schema.groupInvites)
      .where(
        and(
          eq(schema.groupInvites.groupId, groupId),
          eq(schema.groupInvites.invitedUserId, invitedUserId),
          eq(schema.groupInvites.status, 'pending'),
        ),
      );
    return invite ?? null;
  }

  async findPendingDirectInvitesForUser(
    userId: string,
  ): Promise<DirectInviteForUser[]> {
    const rows = await this.db
      .select({
        invite: schema.groupInvites,
        group: {
          id: schema.groups.id,
          name: schema.groups.name,
          description: schema.groups.description,
          avatarUrl: schema.groups.avatarUrl,
        },
        invitedBy: {
          id: schema.users.id,
          username: schema.users.username,
          avatarUrl: schema.users.avatarUrl,
        },
      })
      .from(schema.groupInvites)
      .innerJoin(
        schema.groups,
        eq(schema.groupInvites.groupId, schema.groups.id),
      )
      .innerJoin(
        schema.users,
        eq(schema.groupInvites.createdById, schema.users.id),
      )
      .where(
        and(
          eq(schema.groupInvites.invitedUserId, userId),
          eq(schema.groupInvites.status, 'pending'),
        ),
      )
      .orderBy(desc(schema.groupInvites.createdAt));

    return rows;
  }

  async updateInviteStatus(
    id: string,
    status: GroupInviteStatus,
  ): Promise<GroupInvite | null> {
    const [updated] = await this.db
      .update(schema.groupInvites)
      .set({ status })
      .where(eq(schema.groupInvites.id, id))
      .returning();
    return updated ?? null;
  }

  async incrementInviteUses(id: string): Promise<GroupInvite | null> {
    const [updated] = await this.db
      .update(schema.groupInvites)
      .set({
        usesCount: sql`${schema.groupInvites.usesCount} + 1`,
      })
      .where(eq(schema.groupInvites.id, id))
      .returning();
    return updated ?? null;
  }
}
