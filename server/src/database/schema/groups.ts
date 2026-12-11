import {
  boolean,
  index,
  integer,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './users';

export const groupRoleEnum = pgEnum('group_role', ['owner', 'admin', 'member']);

export const groupInviteStatusEnum = pgEnum('group_invite_status', [
  'pending',
  'accepted',
  'declined',
  'revoked',
]);

export const groups = pgTable('groups', {
  id: uuid('id').defaultRandom().primaryKey(),

  name: varchar('name', { length: 120 }).notNull(),

  description: text('description'),

  avatarUrl: text('avatar_url'),

  allowMemberEvents: boolean('allow_member_events').default(true).notNull(),

  createdById: uuid('created_by_id')
    .notNull()
    .references(() => users.id, { onDelete: 'cascade' }),

  createdAt: timestamp('created_at', { withTimezone: true })
    .defaultNow()
    .notNull(),

  updatedAt: timestamp('updated_at', { withTimezone: true })
    .defaultNow()
    .notNull(),
});

export const groupMembers = pgTable(
  'group_members',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    role: groupRoleEnum('role').default('member').notNull(),

    joinedAt: timestamp('joined_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('group_members_group_user_idx').on(table.groupId, table.userId),
    index('group_members_user_idx').on(table.userId),
  ],
);

export const groupInvites = pgTable(
  'group_invites',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    groupId: uuid('group_id')
      .notNull()
      .references(() => groups.id, { onDelete: 'cascade' }),

    createdById: uuid('created_by_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    code: varchar('code', { length: 64 }).unique(),

    invitedUserId: uuid('invited_user_id').references(() => users.id, {
      onDelete: 'cascade',
    }),

    status: groupInviteStatusEnum('status').default('pending').notNull(),

    maxUses: integer('max_uses'),

    usesCount: integer('uses_count').default(0).notNull(),

    expiresAt: timestamp('expires_at', { withTimezone: true }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('group_invites_group_idx').on(table.groupId),
    index('group_invites_invited_user_idx').on(table.invitedUserId),
  ],
);

export type Group = typeof groups.$inferSelect;
export type CreateGroup = typeof groups.$inferInsert;
export type GroupMember = typeof groupMembers.$inferSelect;
export type GroupInvite = typeof groupInvites.$inferSelect;
