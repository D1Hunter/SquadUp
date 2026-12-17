import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { JwtAccessGuard } from '../auth/guards/jwt-access-auth.guard';
import { CurrentUser } from '../auth/curreny-user.decorator';
import { GroupsService } from './groups.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { CreateInviteLinkDto } from './dto/create-invite-link.dto';
import { CreateDirectInviteDto } from './dto/create-direct-invite.dto';

@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @Post()
  @UseGuards(JwtAccessGuard)
  async createGroup(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateGroupDto,
  ) {
    return this.groupsService.createGroup(userId, dto);
  }

  @Get()
  @UseGuards(JwtAccessGuard)
  async getMyGroups(@CurrentUser('userId') userId: string) {
    return this.groupsService.getMyGroups(userId);
  }

  @Get('invites/me')
  @UseGuards(JwtAccessGuard)
  async getMyDirectInvites(@CurrentUser('userId') userId: string) {
    return this.groupsService.getMyDirectInvites(userId);
  }

  @Post('invites/:inviteId/accept')
  @UseGuards(JwtAccessGuard)
  async acceptDirectInvite(
    @CurrentUser('userId') userId: string,
    @Param('inviteId', ParseUUIDPipe) inviteId: string,
  ) {
    return this.groupsService.respondToDirectInvite(inviteId, userId, 'accept');
  }

  @Post('invites/:inviteId/decline')
  @UseGuards(JwtAccessGuard)
  async declineDirectInvite(
    @CurrentUser('userId') userId: string,
    @Param('inviteId', ParseUUIDPipe) inviteId: string,
  ) {
    return this.groupsService.respondToDirectInvite(inviteId, userId, 'decline');
  }

  @Get('invites/code/:code')
  async previewInviteByCode(@Param('code') code: string) {
    return this.groupsService.previewInviteByCode(code);
  }

  @Post('invites/code/:code/join')
  @UseGuards(JwtAccessGuard)
  async joinByInviteCode(
    @CurrentUser('userId') userId: string,
    @Param('code') code: string,
  ) {
    return this.groupsService.joinByInviteCode(code, userId);
  }

  @Get(':id')
  @UseGuards(JwtAccessGuard)
  async getGroupById(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.groupsService.getGroupById(id, userId);
  }

  @Patch(':id')
  @UseGuards(JwtAccessGuard)
  async updateGroup(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateGroupDto,
  ) {
    return this.groupsService.updateGroup(id, userId, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAccessGuard)
  async deleteGroup(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.groupsService.deleteGroup(id, userId);
  }

  @Get(':id/members')
  @UseGuards(JwtAccessGuard)
  async getMembers(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.groupsService.getMembers(id, userId);
  }

  @Patch(':id/members/:userId/role')
  @UseGuards(JwtAccessGuard)
  async updateMemberRole(
    @CurrentUser('userId') actorId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetUserId: string,
    @Body() dto: UpdateMemberRoleDto,
  ) {
    return this.groupsService.updateMemberRole(id, actorId, targetUserId, dto);
  }

  @Delete(':id/members/:userId')
  @UseGuards(JwtAccessGuard)
  async removeMember(
    @CurrentUser('userId') actorId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) targetUserId: string,
  ) {
    return this.groupsService.removeMember(id, actorId, targetUserId);
  }

  @Post(':id/leave')
  @UseGuards(JwtAccessGuard)
  async leaveGroup(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.groupsService.leaveGroup(id, userId);
  }

  @Post(':id/invites/link')
  @UseGuards(JwtAccessGuard)
  async createInviteLink(
    @CurrentUser('userId') actorId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateInviteLinkDto,
  ) {
    return this.groupsService.createInviteLink(id, actorId, dto);
  }

  @Post(':id/invites/direct')
  @UseGuards(JwtAccessGuard)
  async createDirectInvite(
    @CurrentUser('userId') actorId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CreateDirectInviteDto,
  ) {
    return this.groupsService.createDirectInvite(id, actorId, dto);
  }

  @Get(':id/invites')
  @UseGuards(JwtAccessGuard)
  async getGroupInvites(
    @CurrentUser('userId') actorId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.groupsService.getGroupInvites(id, actorId);
  }

  @Delete(':id/invites/:inviteId')
  @UseGuards(JwtAccessGuard)
  async revokeInvite(
    @CurrentUser('userId') actorId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('inviteId', ParseUUIDPipe) inviteId: string,
  ) {
    return this.groupsService.revokeInvite(id, actorId, inviteId);
  }
}
