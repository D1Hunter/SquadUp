import type { GroupSummary } from '../types';
import { apiRequest } from './client';

export const groupsApi = {
  getMyGroups: () => apiRequest<GroupSummary[]>('/groups'),
};
