import type {
  CreateEventPayload,
  EventItem,
  EventParticipant,
  MyEventsResponse,
  QueryEventsParams,
  UpdateEventPayload,
} from '../types';
import { apiRequest } from './client';

export const eventsApi = {
  findEvents: (params: QueryEventsParams = {}, signal?: AbortSignal) => {
    const qs = new URLSearchParams();
    Object.entries(params).forEach(([key, value]) => {
      if (value !== undefined && value !== null && value !== '') {
        qs.set(key, String(value));
      }
    });
    const query = qs.toString();
    return apiRequest<EventItem[]>(`/events${query ? `?${query}` : ''}`, {
      signal,
    });
  },

  getMyEvents: () => apiRequest<MyEventsResponse>('/events/my'),

  getEventById: (id: string) => apiRequest<EventItem>(`/events/${id}`),

  createEvent: (payload: CreateEventPayload) =>
    apiRequest<EventItem>('/events', {
      method: 'POST',
      body: payload,
    }),

  updateEvent: (id: string, payload: UpdateEventPayload) =>
    apiRequest<EventItem>(`/events/${id}`, {
      method: 'PATCH',
      body: payload,
    }),

  deleteEvent: (id: string) =>
    apiRequest<{ deleted: boolean }>(`/events/${id}`, {
      method: 'DELETE',
    }),

  applyToEvent: (id: string, message?: string) =>
    apiRequest<EventParticipant>(`/events/${id}/join`, {
      method: 'POST',
      body: message ? { message } : {},
    }),

  cancelParticipation: (id: string) =>
    apiRequest<EventParticipant>(`/events/${id}/join`, {
      method: 'DELETE',
    }),

  getParticipants: (id: string) =>
    apiRequest<EventParticipant[]>(`/events/${id}/participants`),

  reviewParticipant: (
    eventId: string,
    userId: string,
    status: 'approved' | 'rejected',
  ) =>
    apiRequest<EventParticipant>(`/events/${eventId}/participants/${userId}`, {
      method: 'PATCH',
      body: { status },
    }),
};
