import {
  doublePrecision,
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
import { groups } from './groups';

export const eventCategoryEnum = pgEnum('event_category', [
  'sports',
  'games',
  'walks',
  'coffee',
  'party',
  'tech',
  'music',
  'travel',
  'other',
]);

export const eventVisibilityEnum = pgEnum('event_visibility', [
  'public',
  'group',
]);

export const participantStatusEnum = pgEnum('participant_status', [
  'pending',
  'approved',
  'rejected',
  'cancelled',
]);

export const events = pgTable(
  'events',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    title: varchar('title', { length: 160 }).notNull(),

    description: text('description').notNull(),

    coverUrl: text('cover_url'),

    category: eventCategoryEnum('category').notNull(),

    visibility: eventVisibilityEnum('visibility').default('public').notNull(),

    groupId: uuid('group_id').references(() => groups.id, {
      onDelete: 'cascade',
    }),

    organizerId: uuid('organizer_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    startsAt: timestamp('starts_at', { withTimezone: true }).notNull(),

    endsAt: timestamp('ends_at', { withTimezone: true }),

    maxParticipants: integer('max_participants').notNull(),

    // Public approximate location (visible on map to guests & non-approved users)
    city: varchar('city', { length: 120 }).notNull(),

    district: varchar('district', { length: 120 }),

    approxLat: doublePrecision('approx_lat').notNull(),

    approxLng: doublePrecision('approx_lng').notNull(),

    approxRadiusM: integer('approx_radius_m').default(500).notNull(),

    // Exact location & contact (only revealed to organizer & approved participants)
    exactLat: doublePrecision('exact_lat').notNull(),

    exactLng: doublePrecision('exact_lng').notNull(),

    exactAddress: text('exact_address').notNull(),

    organizerContact: varchar('organizer_contact', { length: 255 }),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    index('events_approx_coords_idx').on(table.approxLat, table.approxLng),
    index('events_starts_at_idx').on(table.startsAt),
    index('events_category_idx').on(table.category),
    index('events_group_idx').on(table.groupId),
    index('events_organizer_idx').on(table.organizerId),
  ],
);

export const eventParticipants = pgTable(
  'event_participants',
  {
    id: uuid('id').defaultRandom().primaryKey(),

    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),

    userId: uuid('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),

    status: participantStatusEnum('status').default('pending').notNull(),

    message: text('message'),

    createdAt: timestamp('created_at', { withTimezone: true })
      .defaultNow()
      .notNull(),

    updatedAt: timestamp('updated_at', { withTimezone: true })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex('event_participants_event_user_idx').on(
      table.eventId,
      table.userId,
    ),
    index('event_participants_user_idx').on(table.userId),
    index('event_participants_event_status_idx').on(
      table.eventId,
      table.status,
    ),
  ],
);

export type Event = typeof events.$inferSelect;
export type CreateEvent = typeof events.$inferInsert;
export type EventParticipant = typeof eventParticipants.$inferSelect;
