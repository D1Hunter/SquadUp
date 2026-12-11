import {
  CreateEvent,
  Event,
  EventParticipant,
} from '../../database/schema';
import type { EventCategory } from '../dto/create-event.dto';

export const EVENTS_REPOSITORY = Symbol('EVENTS_REPOSITORY');

export type ParticipantStatus = EventParticipant['status'];

export interface EventWithMeta {
  event: Event;
  organizer: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
  group: {
    id: string;
    name: string;
  } | null;
  approvedCount: number;
  myStatus: ParticipantStatus | null;
}

export interface EventParticipantWithUser {
  id: string;
  eventId: string;
  userId: string;
  status: ParticipantStatus;
  message: string | null;
  createdAt: Date;
  updatedAt: Date;
  user: {
    id: string;
    username: string;
    avatarUrl: string | null;
    bio: string | null;
  };
}

export interface FindEventsFilter {
  minLat?: number;
  maxLat?: number;
  minLng?: number;
  maxLng?: number;
  category?: EventCategory;
  dateFrom?: Date;
  dateTo?: Date;
  search?: string;
  visibility: 'all' | 'public' | 'groups';
  groupId?: string;
  userGroupIds: string[];
  onlyWithSpots?: boolean;
  viewerId?: string;
  limit: number;
  offset: number;
}

export interface IEventsRepository {
  create(data: CreateEvent): Promise<Event>;
  findById(id: string): Promise<Event | null>;
  findByIdWithMeta(id: string, viewerId?: string): Promise<EventWithMeta | null>;
  findManyWithMeta(filter: FindEventsFilter): Promise<EventWithMeta[]>;
  findOrganizedByUser(userId: string): Promise<EventWithMeta[]>;
  findParticipatingByUser(userId: string): Promise<EventWithMeta[]>;
  update(id: string, data: Partial<CreateEvent>): Promise<Event | null>;
  delete(id: string): Promise<void>;

  findParticipant(
    eventId: string,
    userId: string,
  ): Promise<EventParticipant | null>;
  upsertParticipant(
    eventId: string,
    userId: string,
    data: { status: ParticipantStatus; message?: string | null },
  ): Promise<EventParticipant>;
  updateParticipantStatus(
    eventId: string,
    userId: string,
    status: ParticipantStatus,
  ): Promise<EventParticipant | null>;
  countApprovedParticipants(eventId: string): Promise<number>;
  findParticipantsWithUsers(
    eventId: string,
    status?: ParticipantStatus,
  ): Promise<EventParticipantWithUser[]>;
}
