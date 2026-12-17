import { CreateNotification, Notification } from '../../database/schema';

export const NOTIFICATIONS_REPOSITORY = Symbol('NOTIFICATIONS_REPOSITORY');

export interface FindNotificationsOptions {
  unreadOnly?: boolean;
  limit?: number;
  offset?: number;
}

export interface INotificationsRepository {
  create(data: CreateNotification): Promise<Notification>;
  findByUserId(
    userId: string,
    options?: FindNotificationsOptions,
  ): Promise<Notification[]>;
  countUnread(userId: string): Promise<number>;
  markAsRead(id: string, userId: string): Promise<Notification | null>;
  markAllAsRead(userId: string): Promise<number>;
}
