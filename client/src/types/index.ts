export type EventCategory =
  | 'sports'
  | 'games'
  | 'walks'
  | 'coffee'
  | 'party'
  | 'tech'
  | 'music'
  | 'travel'
  | 'other';

export type EventVisibility = 'public' | 'group';

export type ParticipantStatus = 'pending' | 'approved' | 'rejected' | 'cancelled';

export type GroupRole = 'owner' | 'admin' | 'member';

export type GroupInviteStatus = 'pending' | 'accepted' | 'declined' | 'revoked';

export type NotificationType =
  | 'event_join_request'
  | 'event_request_approved'
  | 'event_request_rejected'
  | 'group_invite';

export interface UserProfile {
  id: string;
  username: string;
  email: string;
  avatarUrl: string | null;
  bio: string | null;
  interests: string[];
  createdAt: string;
}

export interface PublicUserProfile {
  id: string;
  username: string;
  avatarUrl: string | null;
  bio: string | null;
  interests: string[];
}

export interface UpdateProfilePayload {
  username?: string;
  bio?: string;
  avatarUrl?: string;
  interests?: string[];
}

export interface AuthResponse {
  user: {
    id: string;
    username: string;
    email: string;
  };
  accessToken: string;
  refreshToken: string;
}

export interface EventOrganizer {
  id: string;
  username: string;
  avatarUrl: string | null;
}

export interface EventItem {
  id: string;
  title: string;
  description: string;
  coverUrl: string | null;
  category: EventCategory;
  visibility: EventVisibility;
  groupId: string | null;
  group: { id: string; name: string } | null;
  organizerId: string;
  organizer: EventOrganizer;
  startsAt: string;
  endsAt: string | null;
  maxParticipants: number;
  approvedCount: number;
  myStatus: ParticipantStatus | null;
  isOrganizer: boolean;
  hasExactLocationAccess: boolean;
  city: string;
  district: string | null;
  approxLat: number;
  approxLng: number;
  approxRadiusM: number;
  // Present only when hasExactLocationAccess === true
  exactLat?: number;
  exactLng?: number;
  exactAddress?: string;
  organizerContact?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface EventParticipant {
  id: string;
  eventId: string;
  userId: string;
  status: ParticipantStatus;
  message?: string | null;
  createdAt: string;
  updatedAt: string;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    bio: string | null;
  };
}

export interface MyEventsResponse {
  organized: EventItem[];
  participating: EventItem[];
}

export interface GroupSummary {
  id: string;
  name: string;
  description: string | null;
  avatarUrl: string | null;
  allowMemberEvents: boolean;
  createdById: string;
  createdAt: string;
  updatedAt: string;
  myRole: GroupRole;
  memberCount: number;
}

export interface CreateGroupPayload {
  name: string;
  description?: string;
  avatarUrl?: string;
  allowMemberEvents?: boolean;
}

export interface UpdateGroupPayload {
  name?: string;
  description?: string;
  avatarUrl?: string;
  allowMemberEvents?: boolean;
}

export interface GroupMember {
  id: string;
  groupId: string;
  userId: string;
  role: GroupRole;
  joinedAt: string;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    bio: string | null;
  };
}

export interface GroupInvite {
  id: string;
  groupId: string;
  createdById: string;
  code: string | null;
  invitedUserId: string | null;
  status: GroupInviteStatus;
  maxUses: number | null;
  usesCount: number;
  expiresAt: string | null;
  createdAt: string;
}

export interface GroupInviteWithDetails {
  invite: GroupInvite;
  invitedUser: {
    id: string;
    username: string;
    avatarUrl: string | null;
  } | null;
  createdBy: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}

export interface DirectInviteForUser {
  invite: GroupInvite;
  group: {
    id: string;
    name: string;
    description: string | null;
    avatarUrl: string | null;
  };
  invitedBy: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
}

export interface InviteCodePreview {
  code: string;
  isValid: boolean;
  status: GroupInviteStatus;
  expiresAt: string | null;
  group: {
    id: string;
    name: string;
    description: string | null;
    avatarUrl: string | null;
    memberCount: number;
  };
}

export interface NotificationItem {
  id: string;
  userId: string;
  type: NotificationType;
  title: string;
  body: string | null;
  entityId: string | null;
  isRead: boolean;
  createdAt: string;
}

export interface NotificationsResponse {
  items: NotificationItem[];
  unreadCount: number;
}

export interface QueryEventsParams {
  minLat?: number;
  maxLat?: number;
  minLng?: number;
  maxLng?: number;
  category?: EventCategory;
  dateFrom?: string;
  dateTo?: string;
  search?: string;
  visibility?: 'all' | 'public' | 'groups';
  groupId?: string;
  onlyWithSpots?: boolean;
  limit?: number;
  offset?: number;
}

export interface CreateEventPayload {
  title: string;
  description: string;
  coverUrl?: string;
  category: EventCategory;
  visibility?: EventVisibility;
  groupId?: string;
  startsAt: string;
  endsAt?: string;
  maxParticipants: number;
  city: string;
  district?: string;
  approxLat: number;
  approxLng: number;
  approxRadiusM?: number;
  exactLat: number;
  exactLng: number;
  exactAddress: string;
  organizerContact?: string;
}

export type UpdateEventPayload = Partial<
  Omit<
    CreateEventPayload,
    'visibility' | 'groupId' | 'endsAt' | 'coverUrl' | 'district' | 'organizerContact'
  >
> & {
  endsAt?: string | null;
  coverUrl?: string | null;
  district?: string | null;
  organizerContact?: string | null;
};

export interface UploadResponse {
  url: string;
  key: string;
  mimeType: string;
  size: number;
}
