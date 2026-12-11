import { Module } from '@nestjs/common';
import { UserController } from './user.controller';
import { UserService } from './user.service';
import { UserRepository } from './user.repository';
import { DatabaseModule } from '../database/database.module';
import { USER_REPOSITORY } from './interfaces/user.repository.interface';

@Module({
  imports:[DatabaseModule],
  controllers: [UserController],
  providers: [
    UserService,
    {
      provide: USER_REPOSITORY,
      useClass: UserRepository,
    },
  ],
  exports: [
    USER_REPOSITORY
  ],
})
export class UserModule {}