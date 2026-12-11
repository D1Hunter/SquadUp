import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module';
import { UserModule } from '../user/user.module';
import { NotificationsModule } from '../notifications/notifications.module';
import { GroupsController } from './groups.controller';
import { GroupsService } from './groups.service';
import { GroupsRepository } from './groups.repository';
import { GROUPS_REPOSITORY } from './interfaces/groups.repository.interface';

@Module({
  imports: [DatabaseModule, UserModule, NotificationsModule],
  controllers: [GroupsController],
  providers: [
    GroupsService,
    GroupsRepository,
    {
      provide: GROUPS_REPOSITORY,
      useExisting: GroupsRepository,
    },
  ],
  exports: [GroupsService, GROUPS_REPOSITORY],
})
export class GroupsModule {}
