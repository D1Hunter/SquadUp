import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { GroupsModule } from '../groups/groups.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { EventsController } from './events.controller';
import { EventsService } from './events.service';
import { EventsRepository } from './events.repository';
import { EVENTS_REPOSITORY } from './interfaces/events.repository.interface';

@Module({
  imports: [DatabaseModule, GroupsModule, NotificationsModule],
  controllers: [EventsController],
  providers: [
    EventsService,
    EventsRepository,
    {
      provide: EVENTS_REPOSITORY,
      useExisting: EventsRepository,
    },
  ],
  exports: [EventsService],
})
export class EventsModule {}
