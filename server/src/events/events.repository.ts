import { Inject, Injectable } from '@nestjs/common';
import {
  and,
  asc,
  count,
  desc,
  eq,
  gte,
  ilike,
  inArray,
  lte,
  or,
  SQL,
  sql,
} from 'drizzle-orm';
import { NeonDatabase } from 'drizzle-orm/neon-serverless';
import { DRIZZLE } from '../database/database.module';
import * as schema from '../database/schema';
import {
  CreateEvent,
  Event,
  EventParticipant,
} from '../database/schema';
import {
  EventParticipantWithUser,
  EventWithMeta,
  FindEventsFilter,
  IEventsRepository,
  ParticipantStatus,
} from './interfaces/events.repository.interface';

@Injectable()
export class EventsRepository implements IEventsRepository {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: NeonDatabase,
  ) {}

  async create(data: CreateEvent): Promise<Event> {
    const [created] = await this.db
      .insert(schema.events)
      .values(data)
      .returning();
    return created;
  }

  async findById(id: string): Promise<Event | null> {
    const [event] = await this.db
      .select()
      .from(schema.events)
      .where(eq(schema.events.id, id));
    return event ?? null;
  }

  async findByIdWithMeta(
    id: string,
    viewerId?: string,
  ): Promise<EventWithMeta | null> {
    const rows = await this.db
      .select({
        event: schema.events,
        organizer: {
          id: schema.users.id,
          username: schema.users.username,
          avatarUrl: schema.users.avatarUrl,
        },
        group: {
          id: schema.groups.id,
          name: schema.groups.name,
        },
      })
      .from(schema.events)
      .innerJoin(schema.users, eq(schema.events.organizerId, schema.users.id))
      .leftJoin(schema.groups, eq(schema.events.groupId, schema.groups.id))
      .where(eq(schema.events.id, id));

    if (rows.length === 0) {
      return null;
    }

    const enriched = await this.attachMeta(rows, viewerId);
    return enriched[0] ?? null;
  }

  async findManyWithMeta(filter: FindEventsFilter): Promise<EventWithMeta[]> {
    const conditions: SQL[] = [];

    // Visibility & group access
    if (filter.groupId) {
      conditions.push(eq(schema.events.visibility, 'group'));
      conditions.push(eq(schema.events.groupId, filter.groupId));
    } else if (filter.visibility === 'public') {
      conditions.push(eq(schema.events.visibility, 'public'));
    } else if (filter.visibility === 'groups') {
      if (filter.userGroupIds.length === 0) {
        return [];
      }
      conditions.push(eq(schema.events.visibility, 'group'));
      conditions.push(inArray(schema.events.groupId, filter.userGroupIds));
    } else {
      // 'all': public events OR group events from groups the user belongs to
      if (filter.userGroupIds.length === 0) {
        conditions.push(eq(schema.events.visibility, 'public'));
      } else {
        conditions.push(
          or(
            eq(schema.events.visibility, 'public'),
            and(
              eq(schema.events.visibility, 'group'),
              inArray(schema.events.groupId, filter.userGroupIds),
            ),
          )!,
        );
      }
    }

    // Geo bounding box on APPROXIMATE coordinates only (preserves exact location privacy)
    if (filter.minLat !== undefined) {
      conditions.push(gte(schema.events.approxLat, filter.minLat));
    }
    if (filter.maxLat !== undefined) {
      conditions.push(lte(schema.events.approxLat, filter.maxLat));
    }
    if (filter.minLng !== undefined) {
      conditions.push(gte(schema.events.approxLng, filter.minLng));
    }
    if (filter.maxLng !== undefined) {
      conditions.push(lte(schema.events.approxLng, filter.maxLng));
    }

    if (filter.category) {
      conditions.push(eq(schema.events.category, filter.category));
    }
    if (filter.dateFrom) {
      conditions.push(gte(schema.events.startsAt, filter.dateFrom));
    }
    if (filter.dateTo) {
      conditions.push(lte(schema.events.startsAt, filter.dateTo));
    }
    if (filter.search) {
      const pattern = `%${filter.search}%`;
      conditions.push(
        or(
          ilike(schema.events.title, pattern),
          ilike(schema.events.description, pattern),
          ilike(schema.events.city, pattern),
          ilike(schema.events.district, pattern),
        )!,
      );
    }
    if (filter.onlyWithSpots) {
      conditions.push(
        sql`(SELECT count(*) FROM event_participants ep WHERE ep.event_id = ${schema.events.id} AND ep.status = 'approved') < ${schema.events.maxParticipants}`,
      );
    }

    const rows = await this.db
      .select({
        event: schema.events,
        organizer: {
          id: schema.users.id,
          username: schema.users.username,
          avatarUrl: schema.users.avatarUrl,
        },
        group: {
          id: schema.groups.id,
          name: schema.groups.name,
        },
      })
      .from(schema.events)
      .innerJoin(schema.users, eq(schema.events.organizerId, schema.users.id))
      .leftJoin(schema.groups, eq(schema.events.groupId, schema.groups.id))
      .where(and(...conditions))
      .orderBy(asc(schema.events.startsAt))
      .limit(filter.limit)
      .offset(filter.offset);

    return this.attachMeta(rows, filter.viewerId);
  }

  async findOrganizedByUser(userId: string): Promise<EventWithMeta[]> {
    const rows = await this.db
      .select({
        event: schema.events,
        organizer: {
          id: schema.users.id,
          username: schema.users.username,
          avatarUrl: schema.users.avatarUrl,
        },
        group: {
          id: schema.groups.id,
          name: schema.groups.name,
        },
      })
      .from(schema.events)
      .innerJoin(schema.users, eq(schema.events.organizerId, schema.users.id))
      .leftJoin(schema.groups, eq(schema.events.groupId, schema.groups.id))
      .where(eq(schema.events.organizerId, userId))
      .orderBy(desc(schema.events.startsAt));

    return this.attachMeta(rows, userId);
  }

  async findParticipatingByUser(userId: string): Promise<EventWithMeta[]> {
    const rows = await this.db
      .select({
        event: schema.events,
        organizer: {
          id: schema.users.id,
          username: schema.users.username,
          avatarUrl: schema.users.avatarUrl,
        },
        group: {
          id: schema.groups.id,
          name: schema.groups.name,
        },
      })
      .from(schema.eventParticipants)
      .innerJoin(
        schema.events,
        eq(schema.eventParticipants.eventId, schema.events.id),
      )
      .innerJoin(schema.users, eq(schema.events.organizerId, schema.users.id))
      .leftJoin(schema.groups, eq(schema.events.groupId, schema.groups.id))
      .where(eq(schema.eventParticipants.userId, userId))
      .orderBy(desc(schema.events.startsAt));

    return this.attachMeta(rows, userId);
  }

  async update(
    id: string,
    data: Partial<CreateEvent>,
  ): Promise<Event | null> {
    const [updated] = await this.db
      .update(schema.events)
      .set({
        ...data,
        updatedAt: new Date(),
      })
      .where(eq(schema.events.id, id))
      .returning();
    return updated ?? null;
  }

  async delete(id: string): Promise<void> {
    await this.db.delete(schema.events).where(eq(schema.events.id, id));
  }

  async findParticipant(
    eventId: string,
    userId: string,
  ): Promise<EventParticipant | null> {
    const [row] = await this.db
      .select()
      .from(schema.eventParticipants)
      .where(
        and(
          eq(schema.eventParticipants.eventId, eventId),
          eq(schema.eventParticipants.userId, userId),
        ),
      );
    return row ?? null;
  }

  async upsertParticipant(
    eventId: string,
    userId: string,
    data: { status: ParticipantStatus; message?: string | null },
  ): Promise<EventParticipant> {
    const [row] = await this.db
      .insert(schema.eventParticipants)
      .values({
        eventId,
        userId,
        status: data.status,
        message: data.message ?? null,
      })
      .onConflictDoUpdate({
        target: [
          schema.eventParticipants.eventId,
          schema.eventParticipants.userId,
        ],
        set: {
          status: data.status,
          message: data.message ?? null,
          updatedAt: new Date(),
        },
      })
      .returning();
    return row;
  }

  async updateParticipantStatus(
    eventId: string,
    userId: string,
    status: ParticipantStatus,
  ): Promise<EventParticipant | null> {
    const [updated] = await this.db
      .update(schema.eventParticipants)
      .set({
        status,
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(schema.eventParticipants.eventId, eventId),
          eq(schema.eventParticipants.userId, userId),
        ),
      )
      .returning();
    return updated ?? null;
  }

  async countApprovedParticipants(eventId: string): Promise<number> {
    const [res] = await this.db
      .select({ value: count() })
      .from(schema.eventParticipants)
      .where(
        and(
          eq(schema.eventParticipants.eventId, eventId),
          eq(schema.eventParticipants.status, 'approved'),
        ),
      );
    return Number(res?.value ?? 0);
  }

  async findParticipantsWithUsers(
    eventId: string,
    status?: ParticipantStatus,
  ): Promise<EventParticipantWithUser[]> {
    const conditions: SQL[] = [eq(schema.eventParticipants.eventId, eventId)];
    if (status) {
      conditions.push(eq(schema.eventParticipants.status, status));
    }

    return this.db
      .select({
        id: schema.eventParticipants.id,
        eventId: schema.eventParticipants.eventId,
        userId: schema.eventParticipants.userId,
        status: schema.eventParticipants.status,
        message: schema.eventParticipants.message,
        createdAt: schema.eventParticipants.createdAt,
        updatedAt: schema.eventParticipants.updatedAt,
        user: {
          id: schema.users.id,
          username: schema.users.username,
          avatarUrl: schema.users.avatarUrl,
          bio: schema.users.bio,
        },
      })
      .from(schema.eventParticipants)
      .innerJoin(
        schema.users,
        eq(schema.eventParticipants.userId, schema.users.id),
      )
      .where(and(...conditions))
      .orderBy(asc(schema.eventParticipants.createdAt));
  }

  private async attachMeta(
    rows: Array<{
      event: Event;
      organizer: { id: string; username: string; avatarUrl: string | null };
      group: { id: string; name: string } | null;
    }>,
    viewerId?: string,
  ): Promise<EventWithMeta[]> {
    if (rows.length === 0) {
      return [];
    }

    const eventIds = rows.map((r) => r.event.id);

    const approvedCounts = await this.db
      .select({
        eventId: schema.eventParticipants.eventId,
        total: count(),
      })
      .from(schema.eventParticipants)
      .where(
        and(
          inArray(schema.eventParticipants.eventId, eventIds),
          eq(schema.eventParticipants.status, 'approved'),
        ),
      )
      .groupBy(schema.eventParticipants.eventId);

    const approvedMap = new Map(
      approvedCounts.map((c) => [c.eventId, Number(c.total)]),
    );

    const myStatusMap = new Map<string, ParticipantStatus>();
    if (viewerId) {
      const myRows = await this.db
        .select({
          eventId: schema.eventParticipants.eventId,
          status: schema.eventParticipants.status,
        })
        .from(schema.eventParticipants)
        .where(
          and(
            inArray(schema.eventParticipants.eventId, eventIds),
            eq(schema.eventParticipants.userId, viewerId),
          ),
        );

      for (const row of myRows) {
        myStatusMap.set(row.eventId, row.status);
      }
    }

    return rows.map((row) => ({
      event: row.event,
      organizer: row.organizer,
      group: row.group?.id ? row.group : null,
      approvedCount: approvedMap.get(row.event.id) ?? 0,
      myStatus: myStatusMap.get(row.event.id) ?? null,
    }));
  }
}
