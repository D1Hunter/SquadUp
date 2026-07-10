import { pgTable, timestamp, uuid, varchar } from "drizzle-orm/pg-core";

export const users = pgTable('users', {
    id: uuid('id').defaultRandom().primaryKey(),

    username: varchar('username', {
        length: 255,
    }).notNull(),

    email: varchar('email', {
        length: 255,
    }).notNull().unique(),

    password: varchar('password', {
        length: 255,
    }).notNull(),

    avatarUrl: varchar('avatar_url', {
        length: 255,
    }),

    createdAt: timestamp('created_at', {
        withTimezone: true,
    }).defaultNow().notNull(),

    updatedAt: timestamp('updated_at', {
        withTimezone: true,
    }).defaultNow().notNull(),
});