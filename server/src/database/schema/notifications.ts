import {
  boolean,
  index,
  pgEnum,
  pgTable,
  text,
  timestamp,
  uuid,
  varchar,
} from 'drizzle-orm/pg-core';
import { users } from './users';

export const notificationTypeEnum = pgEnum('notification_type', [
  'event_join_request',
  'event_request_approved',
  'event_request_rejected',
  'group_invite',
]);

export const notifications = pgTable(
  'notifications',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    type: notificationTypeEnum('type').notNull(),

    title: varchar('title', { length: 255 }).notNull(),

    body: text('body'),

    entityId: uuid('entity_id'),

    isRead: boolean('is_read').default(false).notNull(),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [index('notifications_user_read_idx').on(table.userId, table.isRead)],
);

export type Notification = typeof notifications.$inferSelect;
export type CreateNotification = typeof notifications.$inferInsert;
