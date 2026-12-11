import { EventMapper } from './event.mapper';
import { EventWithMeta } from '../interfaces/events.repository.interface';

describe('EventMapper location privacy', () => {
  const baseEvent: EventWithMeta = {
    event: {
      id: '11111111-1111-1111-1111-111111111111',
      title: 'Board games night',
      description: 'Playing Catan and Ticket to Ride',
      coverUrl: null,
      category: 'games',
      visibility: 'public',
      groupId: null,
      organizerId: 'organizer-id',
      startsAt: new Date('2026-12-20T18:00:00Z'),
      endsAt: null,
      maxParticipants: 8,
      city: 'Київ',
      district: 'Поділ',
      approxLat: 50.464,
      approxLng: 30.519,
      approxRadiusM: 500,
      exactLat: 50.465123,
      exactLng: 30.518456,
      exactAddress: 'вул. Сагайдачного, 25, кв. 12',
      organizerContact: 'https://t.me/organizer_handle',
      createdAt: new Date('2026-12-10T10:00:00Z'),
      updatedAt: new Date('2026-12-10T10:00:00Z'),
    },
    organizer: {
      id: 'organizer-id',
      username: 'organizer',
      avatarUrl: null,
    },
    group: null,
    approvedCount: 3,
    myStatus: null,
  };

  it('hides exact location and organizer contact for guests', () => {
    const res = EventMapper.toResponse(baseEvent, undefined);
    expect(res.hasExactLocationAccess).toBe(false);
    expect(res.exactLat).toBeUndefined();
    expect(res.exactLng).toBeUndefined();
    expect(res.exactAddress).toBeUndefined();
    expect(res.organizerContact).toBeUndefined();
    expect(res.approxLat).toBe(50.464);
    expect(res.approxLng).toBe(30.519);
    expect(res.approxRadiusM).toBe(500);
  });

  it('hides exact location for pending or rejected participants', () => {
    for (const status of ['pending', 'rejected', 'cancelled'] as const) {
      const res = EventMapper.toResponse(
        { ...baseEvent, myStatus: status },
        'user-id',
      );
      expect(res.hasExactLocationAccess).toBe(false);
      expect(res.exactLat).toBeUndefined();
      expect(res.exactLng).toBeUndefined();
      expect(res.exactAddress).toBeUndefined();
      expect(res.organizerContact).toBeUndefined();
    }
  });

  it('reveals exact location and contact for approved participants', () => {
    const res = EventMapper.toResponse(
      { ...baseEvent, myStatus: 'approved' },
      'user-id',
    );
    expect(res.hasExactLocationAccess).toBe(true);
    expect(res.exactLat).toBe(50.465123);
    expect(res.exactLng).toBe(30.518456);
    expect(res.exactAddress).toBe('вул. Сагайдачного, 25, кв. 12');
    expect(res.organizerContact).toBe('https://t.me/organizer_handle');
  });

  it('reveals exact location and contact for organizer', () => {
    const res = EventMapper.toResponse(baseEvent, 'organizer-id');
    expect(res.isOrganizer).toBe(true);
    expect(res.hasExactLocationAccess).toBe(true);
    expect(res.exactAddress).toBe('вул. Сагайдачного, 25, кв. 12');
    expect(res.organizerContact).toBe('https://t.me/organizer_handle');
  });
});
