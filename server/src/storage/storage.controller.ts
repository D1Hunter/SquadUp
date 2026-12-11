import {
  BadRequestException,
  Controller,
  Inject,
  Post,
  Query,
  UploadedFile,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { JwtAccessGuard } from '../auth/guards/jwt-access-auth.guard';
import {
  STORAGE_SERVICE,
  UploadFolder,
} from './interfaces/storage.service.interface';
import type { IStorageService } from './interfaces/storage.service.interface';

const VALID_FOLDERS: UploadFolder[] = ['avatars', 'events', 'groups', 'general'];

@Controller('uploads')
export class StorageController {
  constructor(
    @Inject(STORAGE_SERVICE)
    private readonly storageService: IStorageService,
  ) {}

  @Post()
  @UseGuards(JwtAccessGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 5 * 1024 * 1024 },
    }),
  )
  async uploadFile(
    @UploadedFile() file: Express.Multer.File,
    @Query('folder') folder?: string,
  ) {
    const resolvedFolder: UploadFolder =
      folder && VALID_FOLDERS.includes(folder as UploadFolder)
        ? (folder as UploadFolder)
        : folder
          ? (() => {
              throw new BadRequestException(
                'Invalid folder (allowed: avatars, events, groups, general)',
              );
            })()
          : 'general';

    return this.storageService.upload(file, resolvedFolder);
  }
}
