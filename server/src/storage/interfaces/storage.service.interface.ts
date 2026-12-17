export const STORAGE_SERVICE = Symbol('STORAGE_SERVICE');

export type UploadFolder = 'avatars' | 'events' | 'groups' | 'general';

export interface UploadedFileResult {
  url: string;
  key: string;
}

export interface IStorageService {
  upload(
    file: Express.Multer.File,
    folder?: UploadFolder,
  ): Promise<UploadedFileResult>;
  delete(keyOrUrl: string): Promise<void>;
}
