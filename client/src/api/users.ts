import type {
  PublicUserProfile,
  UpdateProfilePayload,
  UserProfile,
} from '../types';
import { apiRequest } from './client';

export const usersApi = {
  getMe: () => apiRequest<UserProfile>('/users/me'),

  updateMe: (payload: UpdateProfilePayload) =>
    apiRequest<UserProfile>('/users/me', {
      method: 'PATCH',
      body: payload,
    }),

  getPublicProfile: (id: string) =>
    apiRequest<PublicUserProfile>(`/users/${id}`),
};
