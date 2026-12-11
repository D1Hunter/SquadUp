import {
  EventParticipantWithUser,
  EventWithMeta,
  ParticipantStatus,
} from '../interfaces/events.repository.interface';

export interface EventResponse {
  id: string;
  title: string;
  description: string;
  coverUrl: string | null;
  category: string;
  visibility: string;
  groupId: string | null;
  group: { id: string; name: string } | null;
  organizerId: string;
  organizer: {
    id: string;
    username: string;
    avatarUrl: string | null;
  };
  startsAt: Date;
  endsAt: Date | null;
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
  // Only present when hasExactLocationAccess === true
  exactLat?: number;
  exactLng?: number;
  exactAddress?: string;
  organizerContact?: string | null;
  createdAt: Date;
  updatedAt: Date;
}

export class EventMapper {
  /**
   * CRITICAL PRIVACY FILTER:
   * exactLat, exactLng, exactAddress, and organizerContact are ONLY included
   * when viewer is the event organizer OR an approved participant.
   */
  static toResponse(
    data: EventWithMeta,
    viewerId?: string,
  ): EventResponse {
    const { event, organizer, group, approvedCount, myStatus } = data;
    const isOrganizer = Boolean(viewerId && viewerId === event.organizerId);
    const hasExactLocationAccess = isOrganizer || myStatus === 'approved';

    const base: EventResponse = {
      id: event.id,
      title: event.title,
      description: event.description,
      coverUrl: event.coverUrl,
      category: event.category,
      visibility: event.visibility,
      groupId: event.groupId,
      group,
      organizerId: event.organizerId,
      organizer,
      startsAt: event.startsAt,
      endsAt: event.endsAt,
      maxParticipants: event.maxParticipants,
      approvedCount,
      myStatus,
      isOrganizer,
      hasExactLocationAccess,
      city: event.city,
      district: event.district,
      approxLat: event.approxLat,
      approxLng: event.approxLng,
      approxRadiusM: event.approxRadiusM,
      createdAt: event.createdAt,
      updatedAt: event.updatedAt,
    };

    if (hasExactLocationAccess) {
      base.exactLat = event.exactLat;
      base.exactLng = event.exactLng;
      base.exactAddress = event.exactAddress;
      base.organizerContact = event.organizerContact;
    }

    return base;
  }

  static toParticipantResponse(
    participant: EventParticipantWithUser,
    includePrivateMessage: boolean,
  ) {
    return {
      id: participant.id,
      eventId: participant.eventId,
      userId: participant.userId,
      status: participant.status,
      ...(includePrivateMessage ? { message: participant.message } : {}),
      createdAt: participant.createdAt,
      updatedAt: participant.updatedAt,
      user: participant.user,
    };
  }
}
