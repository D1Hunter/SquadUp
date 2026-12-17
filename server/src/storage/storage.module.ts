import { Module } from '@nestjs/common';
import { LocalStorageService } from './local-storage.service';
import { STORAGE_SERVICE } from './interfaces/storage.service.interface';
import { StorageController } from './storage.controller';

@Module({
  controllers: [StorageController],
  providers: [
    LocalStorageService,
    {
      provide: STORAGE_SERVICE,
      useExisting: LocalStorageService,
    },
  ],
  exports: [LocalStorageService, STORAGE_SERVICE],
})
export class StorageModule {}
