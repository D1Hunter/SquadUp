import { pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";
import { users } from "./users";

export const tokens = pgTable('tokens', {
    id: uuid('id')
        .defaultRandom()
        .primaryKey(),

    userId: uuid('user_id')
        .notNull()
        .unique()
        .references(() => users.id, {
            onDelete: 'cascade',
        }),

    refreshToken: varchar('refresh_token', { length: 255 }).notNull(),

    createdAt: timestamp('created_at', {
        withTimezone: true,
    })
        .defaultNow()
        .notNull(),

    updatedAt: timestamp('updated_at', {
        withTimezone: true,
    })
        .defaultNow()
        .notNull(),
});

export type Token = typeof tokens.$inferSelect;
export type CreateToken = typeof tokens.$inferInsert;