import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { CreateNotification, Notification } from '../database/schema';
import { GetNotificationsQueryDto } from './dto/get-notifications-query.dto';
import { NOTIFICATIONS_REPOSITORY } from './interfaces/notifications.repository.interface';
import type { INotificationsRepository } from './interfaces/notifications.repository.interface';

@Injectable()
export class NotificationsService {
  constructor(
    @Inject(NOTIFICATIONS_REPOSITORY)
    private readonly notificationsRepository: INotificationsRepository,
  ) {}

  async create(data: CreateNotification): Promise<Notification> {
    return this.notificationsRepository.create(data);
  }

  async getUserNotifications(userId: string, query: GetNotificationsQueryDto) {
    const [items, unreadCount] = await Promise.all([
      this.notificationsRepository.findByUserId(userId, {
        unreadOnly: query.unreadOnly,
        limit: query.limit,
        offset: query.offset,
      }),
      this.notificationsRepository.countUnread(userId),
    ]);

    return {
      items,
      unreadCount,
    };
  }

  async getUnreadCount(userId: string) {
    const unreadCount = await this.notificationsRepository.countUnread(userId);
    return { unreadCount };
  }

  async markAsRead(userId: string, notificationId: string) {
    const updated = await this.notificationsRepository.markAsRead(
      notificationId,
      userId,
    );
    if (!updated) {
      throw new NotFoundException('Notification not found');
    }
    return updated;
  }

  async markAllAsRead(userId: string) {
    const updatedCount = await this.notificationsRepository.markAllAsRead(userId);
    return { updatedCount };
  }
}
