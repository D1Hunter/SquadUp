import type { AuthResponse, UserProfile } from '../types';
import { apiRequest } from './client';

export const authApi = {
  login: (payload: { email: string; password: string }) =>
    apiRequest<AuthResponse>('/auth/login', {
      method: 'POST',
      body: payload,
      skipAuthRefresh: true,
    }),

  register: (payload: { username: string; email: string; password: string }) =>
    apiRequest<AuthResponse>('/auth/register', {
      method: 'POST',
      body: payload,
      skipAuthRefresh: true,
    }),

  logout: () =>
    apiRequest<void>('/auth/logout', {
      method: 'POST',
      skipAuthRefresh: true,
    }),

  getMe: () => apiRequest<UserProfile>('/users/me'),
};
