import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { GroupsService } from '../groups/groups.service';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { JoinEventDto } from './dto/join-event.dto';
import { ReviewParticipantDto } from './dto/review-participant.dto';
import { EVENTS_REPOSITORY } from './interfaces/events.repository.interface';
import type { IEventsRepository } from './interfaces/events.repository.interface';
import { EventMapper } from './mappers/event.mapper';

@Injectable()
export class EventsService {
  constructor(
    @Inject(EVENTS_REPOSITORY)
    private readonly eventsRepository: IEventsRepository,
    private readonly groupsService: GroupsService,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createEvent(userId: string, dto: CreateEventDto) {
    const startsAt = new Date(dto.startsAt);
    const endsAt = dto.endsAt ? new Date(dto.endsAt) : null;

    if (endsAt && endsAt <= startsAt) {
      throw new BadRequestException(
        'Event end time must be later than start time',
      );
    }

    const visibility = dto.visibility ?? 'public';
    let groupId: string | null = null;

    if (visibility === 'group') {
      if (!dto.groupId) {
        throw new BadRequestException(
          'groupId is required for group events',
        );
      }
      const canCreate = await this.groupsService.canUserCreateGroupEvent(
        dto.groupId,
        userId,
      );
      if (!canCreate) {
        throw new ForbiddenException(
          'You do not have permission to create events in this group',
        );
      }
      groupId = dto.groupId;
    }

    const created = await this.eventsRepository.create({
      title: dto.title.trim(),
      description: dto.description.trim(),
      coverUrl: dto.coverUrl ?? null,
      category: dto.category,
      visibility,
      groupId,
      organizerId: userId,
      startsAt,
      endsAt,
      maxParticipants: dto.maxParticipants,
      city: dto.city.trim(),
      district: dto.district?.trim() ?? null,
      approxLat: dto.approxLat,
      approxLng: dto.approxLng,
      approxRadiusM: dto.approxRadiusM ?? 500,
      exactLat: dto.exactLat,
      exactLng: dto.exactLng,
      exactAddress: dto.exactAddress.trim(),
      organizerContact: dto.organizerContact?.trim() ?? null,
    });

    const withMeta = await this.eventsRepository.findByIdWithMeta(
      created.id,
      userId,
    );
    return EventMapper.toResponse(withMeta!, userId);
  }

  async findEvents(query: QueryEventsDto, viewerId?: string) {
    const userGroupIds = viewerId
      ? await this.groupsService.getUserGroupIds(viewerId)
      : [];

    if (query.groupId) {
      if (!viewerId || !userGroupIds.includes(query.groupId)) {
        throw new ForbiddenException(
          'Only group members can access events of this group',
        );
      }
    }

    const effectiveVisibility = viewerId
      ? (query.visibility ?? 'all')
      : 'public';

    const items = await this.eventsRepository.findManyWithMeta({
      minLat: query.minLat,
      maxLat: query.maxLat,
      minLng: query.minLng,
      maxLng: query.maxLng,
      category: query.category,
      dateFrom: query.dateFrom ? new Date(query.dateFrom) : undefined,
      dateTo: query.dateTo ? new Date(query.dateTo) : undefined,
      search: query.search?.trim() || undefined,
      visibility: effectiveVisibility,
      groupId: query.groupId,
      userGroupIds,
      onlyWithSpots: query.onlyWithSpots,
      viewerId,
      limit: query.limit ?? 100,
      offset: query.offset ?? 0,
    });

    return items.map((item) => EventMapper.toResponse(item, viewerId));
  }

  async getMyEvents(userId: string) {
    const [organized, participating] = await Promise.all([
      this.eventsRepository.findOrganizedByUser(userId),
      this.eventsRepository.findParticipatingByUser(userId),
    ]);

    return {
      organized: organized.map((item) => EventMapper.toResponse(item, userId)),
      participating: participating.map((item) =>
        EventMapper.toResponse(item, userId),
      ),
    };
  }

  async getEventById(eventId: string, viewerId?: string) {
    const data = await this.eventsRepository.findByIdWithMeta(eventId, viewerId);
    if (!data) {
      throw new NotFoundException('Event not found');
    }

    await this.assertCanViewEvent(data.event.visibility, data.event.groupId, viewerId);

    return EventMapper.toResponse(data, viewerId);
  }

  async updateEvent(eventId: string, userId: string, dto: UpdateEventDto) {
    const existing = await this.eventsRepository.findById(eventId);
    if (!existing) {
      throw new NotFoundException('Event not found');
    }

    if (existing.organizerId !== userId) {
      throw new ForbiddenException('Only the event organizer can edit this event');
    }

    const nextStartsAt = dto.startsAt ? new Date(dto.startsAt) : existing.startsAt;
    const nextEndsAt =
      dto.endsAt === null
        ? null
        : dto.endsAt !== undefined
          ? new Date(dto.endsAt)
          : existing.endsAt;

    if (nextEndsAt && nextEndsAt <= nextStartsAt) {
      throw new BadRequestException(
        'Event end time must be later than start time',
      );
    }

    if (dto.maxParticipants !== undefined) {
      const approvedCount =
        await this.eventsRepository.countApprovedParticipants(eventId);
      if (dto.maxParticipants < approvedCount) {
        throw new BadRequestException(
          `Cannot reduce maxParticipants below current approved count (${approvedCount})`,
        );
      }
    }

    await this.eventsRepository.update(eventId, {
      ...(dto.title !== undefined ? { title: dto.title.trim() } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description.trim() }
        : {}),
      ...(dto.coverUrl !== undefined ? { coverUrl: dto.coverUrl } : {}),
      ...(dto.category !== undefined ? { category: dto.category } : {}),
      ...(dto.startsAt !== undefined ? { startsAt: nextStartsAt } : {}),
      ...(dto.endsAt !== undefined ? { endsAt: nextEndsAt } : {}),
      ...(dto.maxParticipants !== undefined
        ? { maxParticipants: dto.maxParticipants }
        : {}),
      ...(dto.city !== undefined ? { city: dto.city.trim() } : {}),
      ...(dto.district !== undefined
        ? { district: dto.district ? dto.district.trim() : null }
        : {}),
      ...(dto.approxLat !== undefined ? { approxLat: dto.approxLat } : {}),
      ...(dto.approxLng !== undefined ? { approxLng: dto.approxLng } : {}),
      ...(dto.approxRadiusM !== undefined
        ? { approxRadiusM: dto.approxRadiusM }
        : {}),
      ...(dto.exactLat !== undefined ? { exactLat: dto.exactLat } : {}),
      ...(dto.exactLng !== undefined ? { exactLng: dto.exactLng } : {}),
      ...(dto.exactAddress !== undefined
        ? { exactAddress: dto.exactAddress.trim() }
        : {}),
      ...(dto.organizerContact !== undefined
        ? {
            organizerContact: dto.organizerContact
              ? dto.organizerContact.trim()
              : null,
          }
        : {}),
    });

    const updated = await this.eventsRepository.findByIdWithMeta(eventId, userId);
    return EventMapper.toResponse(updated!, userId);
  }

  async deleteEvent(eventId: string, userId: string) {
    const existing = await this.eventsRepository.findById(eventId);
    if (!existing) {
      throw new NotFoundException('Event not found');
    }

    if (existing.organizerId !== userId) {
      throw new ForbiddenException('Only the event organizer can delete this event');
    }

    await this.eventsRepository.delete(eventId);
    return { deleted: true };
  }

  async applyToEvent(eventId: string, userId: string, dto: JoinEventDto) {
    const event = await this.eventsRepository.findById(eventId);
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    await this.assertCanViewEvent(event.visibility, event.groupId, userId);

    if (event.organizerId === userId) {
      throw new BadRequestException('Organizer cannot apply to their own event');
    }

    const existing = await this.eventsRepository.findParticipant(eventId, userId);
    if (existing) {
      if (existing.status === 'pending') {
        throw new ConflictException('You have already applied to this event');
      }
      if (existing.status === 'approved') {
        throw new ConflictException('You are already an approved participant of this event');
      }
      if (existing.status === 'rejected') {
        throw new ForbiddenException('Your request to join this event was rejected');
      }
    }

    const approvedCount =
      await this.eventsRepository.countApprovedParticipants(eventId);
    if (approvedCount >= event.maxParticipants) {
      throw new BadRequestException('No available spots left for this event');
    }

    const participant = await this.eventsRepository.upsertParticipant(
      eventId,
      userId,
      {
        status: 'pending',
        message: dto.message?.trim() ?? null,
      },
    );

    await this.notificationsService.create({
      userId: event.organizerId,
      type: 'event_join_request',
      title: `Нова заявка на івент "${event.title}"`,
      body: dto.message?.trim()
        ? `Повідомлення від учасника: "${dto.message.trim()}"`
        : 'Користувач подав заявку на участь у вашому івенті.',
      entityId: event.id,
    });

    return participant;
  }

  async cancelParticipation(eventId: string, userId: string) {
    const existing = await this.eventsRepository.findParticipant(eventId, userId);
    if (!existing) {
      throw new NotFoundException('Participation request not found');
    }

    if (existing.status === 'cancelled') {
      return existing;
    }

    return this.eventsRepository.updateParticipantStatus(
      eventId,
      userId,
      'cancelled',
    );
  }

  async getParticipants(eventId: string, viewerId?: string) {
    const event = await this.eventsRepository.findById(eventId);
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    await this.assertCanViewEvent(event.visibility, event.groupId, viewerId);

    const isOrganizer = Boolean(viewerId && viewerId === event.organizerId);

    const participants = await this.eventsRepository.findParticipantsWithUsers(
      eventId,
      isOrganizer ? undefined : 'approved',
    );

    return participants.map((p) =>
      EventMapper.toParticipantResponse(p, isOrganizer),
    );
  }

  async reviewParticipant(
    eventId: string,
    organizerId: string,
    participantUserId: string,
    dto: ReviewParticipantDto,
  ) {
    const event = await this.eventsRepository.findById(eventId);
    if (!event) {
      throw new NotFoundException('Event not found');
    }

    if (event.organizerId !== organizerId) {
      throw new ForbiddenException(
        'Only the event organizer can approve or reject requests',
      );
    }

    const participant = await this.eventsRepository.findParticipant(
      eventId,
      participantUserId,
    );
    if (!participant) {
      throw new NotFoundException('Participant request not found');
    }

    if (dto.status === 'approved' && participant.status !== 'approved') {
      const approvedCount =
        await this.eventsRepository.countApprovedParticipants(eventId);
      if (approvedCount >= event.maxParticipants) {
        throw new BadRequestException(
          'Maximum number of participants reached for this event',
        );
      }
    }

    const updated = await this.eventsRepository.updateParticipantStatus(
      eventId,
      participantUserId,
      dto.status,
    );

    await this.notificationsService.create({
      userId: participantUserId,
      type:
        dto.status === 'approved'
          ? 'event_request_approved'
          : 'event_request_rejected',
      title:
        dto.status === 'approved'
          ? `Заявку на "${event.title}" схвалено!`
          : `Заявку на "${event.title}" відхилено`,
      body:
        dto.status === 'approved'
          ? 'Вам відкрито точну локацію, адресу та контакт організатора.'
          : 'Організатор відхилив вашу заявку на участь у цьому івенті.',
      entityId: event.id,
    });

    return updated;
  }

  private async assertCanViewEvent(
    visibility: string,
    groupId: string | null,
    viewerId?: string,
  ) {
    if (visibility !== 'group' || !groupId) {
      return;
    }

    if (!viewerId) {
      throw new ForbiddenException(
        'This event is only accessible to members of the private group',
      );
    }

    const role = await this.groupsService.getMemberRole(groupId, viewerId);
    if (!role) {
      throw new ForbiddenException(
        'This event is only accessible to members of the private group',
      );
    }
  }
}
