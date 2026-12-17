import { Inject, Injectable } from '@nestjs/common';
import { and, count, desc, eq } from 'drizzle-orm';
import { NeonDatabase } from 'drizzle-orm/neon-serverless';
import { DRIZZLE } from '../database/database.module';
import * as schema from '../database/schema';
import { CreateNotification, Notification } from '../database/schema';
import {
  FindNotificationsOptions,
  INotificationsRepository,
} from './interfaces/notifications.repository.interface';

@Injectable()
export class NotificationsRepository implements INotificationsRepository {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: NeonDatabase,
  ) {}

  async create(data: CreateNotification): Promise<Notification> {
    const [created] = await this.db
      .insert(schema.notifications)
      .values(data)
      .returning();
    return created;
  }

  async findByUserId(
    userId: string,
    options: FindNotificationsOptions = {},
  ): Promise<Notification[]> {
    const { unreadOnly = false, limit = 30, offset = 0 } = options;

    const conditions = [eq(schema.notifications.userId, userId)];
    if (unreadOnly) {
      conditions.push(eq(schema.notifications.isRead, false));
    }

    return this.db
      .select()
      .from(schema.notifications)
      .where(and(...conditions))
      .orderBy(desc(schema.notifications.createdAt))
      .limit(limit)
      .offset(offset);
  }

  async countUnread(userId: string): Promise<number> {
    const [result] = await this.db
      .select({ value: count() })
      .from(schema.notifications)
      .where(
        and(
          eq(schema.notifications.userId, userId),
          eq(schema.notifications.isRead, false),
        ),
      );
    return Number(result?.value ?? 0);
  }

  async markAsRead(id: string, userId: string): Promise<Notification | null> {
    const [updated] = await this.db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(schema.notifications.id, id),
          eq(schema.notifications.userId, userId),
        ),
      )
      .returning();
    return updated ?? null;
  }

  async markAllAsRead(userId: string): Promise<number> {
    const updated = await this.db
      .update(schema.notifications)
      .set({ isRead: true })
      .where(
        and(
          eq(schema.notifications.userId, userId),
          eq(schema.notifications.isRead, false),
        ),
      )
      .returning({ id: schema.notifications.id });
    return updated.length;
  }
}
