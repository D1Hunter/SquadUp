export class UserResponseDto {
  id!: string;
  username!: string;
  email!: string;
  avatarUrl!: string | null;
  bio!: string | null;
  interests!: string[];
  createdAt!: Date;
}

export class PublicUserResponseDto {
  id!: string;
  username!: string;
  avatarUrl!: string | null;
  bio!: string | null;
  interests!: string[];
}
