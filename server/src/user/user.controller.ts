import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  UseGuards,
} from '@nestjs/common';
import { UserService } from './user.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { JwtAccessGuard } from '../auth/guards/jwt-access-auth.guard';
import { CurrentUser } from '../auth/curreny-user.decorator';

@Controller('users')
export class UserController {
  constructor(private readonly userService: UserService) {}

  @Get('me')
  @UseGuards(JwtAccessGuard)
  async getMyProfile(@CurrentUser('userId') userId: string) {
    return this.userService.getPrivateProfile(userId);
  }

  @Patch('me')
  @UseGuards(JwtAccessGuard)
  async updateMyProfile(
    @CurrentUser('userId') userId: string,
    @Body() dto: UpdateProfileDto,
  ) {
    return this.userService.updateProfile(userId, dto);
  }

  @Get(':id')
  async getPublicProfile(@Param('id', ParseUUIDPipe) id: string) {
    return this.userService.getPublicProfile(id);
  }
}
