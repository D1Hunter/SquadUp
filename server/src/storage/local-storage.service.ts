import {
  BadRequestException,
  Injectable,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { randomUUID } from 'node:crypto';
import { mkdir, unlink, writeFile } from 'node:fs/promises';
import { extname, join, normalize, resolve } from 'node:path';
import {
  IStorageService,
  UploadedFileResult,
  UploadFolder,
} from './interfaces/storage.service.interface';

const ALLOWED_MIME_TYPES: Record<string, string> = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
  'image/gif': '.gif',
};

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const ALLOWED_FOLDERS = new Set<UploadFolder>([
  'avatars',
  'events',
  'groups',
  'general',
]);

@Injectable()
export class LocalStorageService implements IStorageService {
  private readonly uploadRoot: string;
  private readonly publicUrlPrefix: string;

  constructor(private readonly configService: ConfigService) {
    const uploadDir =
      this.configService.get<string>('storage.uploadDir') ?? 'uploads';
    this.uploadRoot = resolve(process.cwd(), uploadDir);
    const prefix =
      this.configService.get<string>('storage.publicUrlPrefix') ?? '/uploads';
    this.publicUrlPrefix = prefix.replace(/\/+$/, '');
  }

  async upload(
    file: Express.Multer.File,
    folder: UploadFolder = 'general',
  ): Promise<UploadedFileResult> {
    if (!file) {
      throw new BadRequestException('File is required');
    }

    if (!ALLOWED_FOLDERS.has(folder)) {
      throw new BadRequestException('Invalid upload folder');
    }

    const mappedExt = ALLOWED_MIME_TYPES[file.mimetype];
    if (!mappedExt) {
      throw new BadRequestException(
        'Only JPEG, PNG, WEBP, or GIF images are supported',
      );
    }

    if (file.size > MAX_FILE_SIZE_BYTES) {
      throw new BadRequestException('File size must not exceed 5 MB');
    }

    const ext = mappedExt || extname(file.originalname).toLowerCase();
    const filename = `${randomUUID()}${ext}`;
    const targetDir = join(this.uploadRoot, folder);

    await mkdir(targetDir, { recursive: true });
    await writeFile(join(targetDir, filename), file.buffer);

    const key = `${folder}/${filename}`;
    const url = `${this.publicUrlPrefix}/${key}`;

    return { url, key };
  }

  async delete(keyOrUrl: string): Promise<void> {
    if (!keyOrUrl) {
      return;
    }

    let relativeKey = keyOrUrl;
    if (relativeKey.startsWith(this.publicUrlPrefix + '/')) {
      relativeKey = relativeKey.slice(this.publicUrlPrefix.length + 1);
    }
    relativeKey = relativeKey.replace(/^\/+/, '');

    const targetPath = resolve(this.uploadRoot, normalize(relativeKey));
    if (!targetPath.startsWith(this.uploadRoot)) {
      return;
    }

    try {
      await unlink(targetPath);
    } catch {
      // Ignore if file already removed
    }
  }
}
