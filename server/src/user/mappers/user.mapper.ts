import { User } from '../../database/schema';
import {
  PublicUserResponseDto,
  UserResponseDto,
} from '../dto/user-response.dto';

export class UserMapper {
  static toPrivateProfile(user: User): UserResponseDto {
    return {
      id: user.id,
      username: user.username,
      email: user.email,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      interests: user.interests,
      createdAt: user.createdAt,
    };
  }

  static toPublicProfile(user: User): PublicUserResponseDto {
    return {
      id: user.id,
      username: user.username,
      avatarUrl: user.avatarUrl,
      bio: user.bio,
      interests: user.interests,
    };
  }
}
