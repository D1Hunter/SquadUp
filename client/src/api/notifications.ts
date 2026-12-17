import type { NotificationItem, NotificationsResponse } from '../types';
import { apiRequest } from './client';

export const notificationsApi = {
  list: (params: { unreadOnly?: boolean; limit?: number; offset?: number } = {}) => {
    const sp = new URLSearchParams();
    if (params.unreadOnly !== undefined) {
      sp.set('unreadOnly', String(params.unreadOnly));
    }
    if (params.limit !== undefined) {
      sp.set('limit', String(params.limit));
    }
    if (params.offset !== undefined) {
      sp.set('offset', String(params.offset));
    }
    const qs = sp.toString();
    return apiRequest<NotificationsResponse>(
      `/notifications${qs ? `?${qs}` : ''}`,
    );
  },

  getUnreadCount: () =>
    apiRequest<{ unreadCount: number }>('/notifications/unread-count'),

  markAsRead: (id: string) =>
    apiRequest<NotificationItem>(`/notifications/${id}/read`, {
      method: 'PATCH',
    }),

  markAllAsRead: () =>
    apiRequest<{ updatedCount: number }>('/notifications/read-all', {
      method: 'PATCH',
    }),
};
