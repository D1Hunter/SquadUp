import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { UserRepository } from './user.repository';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { UserMapper } from './mappers/user.mapper';

@Injectable()
export class UserService {
  constructor(private readonly userRepository: UserRepository) {}

  async getPrivateProfile(userId: string) {
    const user = await this.userRepository.findOneById(userId);
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return UserMapper.toPrivateProfile(user);
  }

  async getPublicProfile(userId: string) {
    const user = await this.userRepository.findOneById(userId);
    if (!user) {
      throw new NotFoundException('User not found.');
    }
    return UserMapper.toPublicProfile(user);
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    if (dto.username) {
      const existing = await this.userRepository.findOneByUsername(
        dto.username,
      );
      if (existing && existing.id !== userId) {
        throw new ConflictException('This username is already taken.');
      }
    }

    const updated = await this.userRepository.update(userId, dto);
    if (!updated) {
      throw new NotFoundException('User not found.');
    }

    return UserMapper.toPrivateProfile(updated);
  }
}
