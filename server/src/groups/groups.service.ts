import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Inject,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { USER_REPOSITORY } from '../user/interfaces/user.repository.interface';
import type { IUserRepository } from '../user/interfaces/user.repository.interface';
import { NotificationsService } from '../notifications/notifications.service';
import { CreateGroupDto } from './dto/create-group.dto';
import { UpdateGroupDto } from './dto/update-group.dto';
import { UpdateMemberRoleDto } from './dto/update-member-role.dto';
import { CreateInviteLinkDto } from './dto/create-invite-link.dto';
import { CreateDirectInviteDto } from './dto/create-direct-invite.dto';
import {
  GROUPS_REPOSITORY,
  GroupRole,
} from './interfaces/groups.repository.interface';
import type { IGroupsRepository } from './interfaces/groups.repository.interface';

@Injectable()
export class GroupsService {
  constructor(
    @Inject(GROUPS_REPOSITORY)
    private readonly groupsRepository: IGroupsRepository,
    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,
    private readonly notificationsService: NotificationsService,
  ) {}

  async createGroup(userId: string, dto: CreateGroupDto) {
    const group = await this.groupsRepository.createGroup({
      name: dto.name.trim(),
      description: dto.description?.trim() ?? null,
      avatarUrl: dto.avatarUrl ?? null,
      allowMemberEvents: dto.allowMemberEvents ?? true,
      createdById: userId,
    });

    await this.groupsRepository.addMember(group.id, userId, 'owner');

    return {
      ...group,
      myRole: 'owner' as GroupRole,
      memberCount: 1,
    };
  }

  async getMyGroups(userId: string) {
    const summaries = await this.groupsRepository.findUserGroups(userId);
    return summaries.map((s) => ({
      ...s.group,
      myRole: s.myRole,
      memberCount: s.memberCount,
    }));
  }

  async getGroupById(groupId: string, userId: string) {
    const group = await this.groupsRepository.findGroupById(groupId);
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    const membership = await this.groupsRepository.findMember(groupId, userId);
    if (!membership) {
      throw new ForbiddenException('Only group members can access this group');
    }

    const memberCount = await this.groupsRepository.countMembers(groupId);

    return {
      ...group,
      myRole: membership.role,
      memberCount,
    };
  }

  async updateGroup(groupId: string, userId: string, dto: UpdateGroupDto) {
    await this.assertAdminOrOwner(groupId, userId);

    const updated = await this.groupsRepository.updateGroup(groupId, {
      ...(dto.name !== undefined ? { name: dto.name.trim() } : {}),
      ...(dto.description !== undefined
        ? { description: dto.description ? dto.description.trim() : null }
        : {}),
      ...(dto.avatarUrl !== undefined ? { avatarUrl: dto.avatarUrl } : {}),
      ...(dto.allowMemberEvents !== undefined
        ? { allowMemberEvents: dto.allowMemberEvents }
        : {}),
    });

    if (!updated) {
      throw new NotFoundException('Group not found');
    }

    return updated;
  }

  async deleteGroup(groupId: string, userId: string) {
    await this.assertOwner(groupId, userId);
    await this.groupsRepository.deleteGroup(groupId);
    return { deleted: true };
  }

  async getMembers(groupId: string, userId: string) {
    const membership = await this.groupsRepository.findMember(groupId, userId);
    if (!membership) {
      throw new ForbiddenException('Only group members can view the member list');
    }

    return this.groupsRepository.findMembersWithUsers(groupId);
  }

  async updateMemberRole(
    groupId: string,
    actorId: string,
    targetUserId: string,
    dto: UpdateMemberRoleDto,
  ) {
    await this.assertOwner(groupId, actorId);

    if (actorId === targetUserId) {
      throw new BadRequestException('Group owner cannot change their own role');
    }

    const target = await this.groupsRepository.findMember(groupId, targetUserId);
    if (!target) {
      throw new NotFoundException('Member not found in this group');
    }

    if (target.role === 'owner') {
      throw new ForbiddenException('Cannot change the role of the group owner');
    }

    return this.groupsRepository.updateMemberRole(groupId, targetUserId, dto.role);
  }

  async removeMember(groupId: string, actorId: string, targetUserId: string) {
    const actor = await this.groupsRepository.findMember(groupId, actorId);
    if (!actor) {
      throw new ForbiddenException('You are not a member of this group');
    }

    const target = await this.groupsRepository.findMember(groupId, targetUserId);
    if (!target) {
      throw new NotFoundException('Member not found in this group');
    }

    if (target.role === 'owner') {
      throw new ForbiddenException('Cannot remove the group owner');
    }

    const isSelf = actorId === targetUserId;
    if (!isSelf) {
      if (actor.role === 'member') {
        throw new ForbiddenException('Insufficient permissions to remove member');
      }
      if (actor.role === 'admin' && target.role === 'admin') {
        throw new ForbiddenException('Admin cannot remove another admin');
      }
    }

    await this.groupsRepository.removeMember(groupId, targetUserId);
    return { removed: true };
  }

  async leaveGroup(groupId: string, userId: string) {
    return this.removeMember(groupId, userId, userId);
  }

  async createInviteLink(
    groupId: string,
    actorId: string,
    dto: CreateInviteLinkDto,
  ) {
    await this.assertAdminOrOwner(groupId, actorId);

    const code = randomBytes(12).toString('base64url');
    const expiresAt = dto.expiresInHours
      ? new Date(Date.now() + dto.expiresInHours * 60 * 60 * 1000)
      : null;

    return this.groupsRepository.createInvite({
      groupId,
      createdById: actorId,
      code,
      maxUses: dto.maxUses ?? null,
      expiresAt,
    });
  }

  async createDirectInvite(
    groupId: string,
    actorId: string,
    dto: CreateDirectInviteDto,
  ) {
    const group = await this.assertAdminOrOwner(groupId, actorId);

    const identifier = dto.identifier.trim();
    const targetUser = identifier.includes('@')
      ? await this.userRepository.findOneByEmail(identifier.toLowerCase())
      : await this.userRepository.findOneByUsername(identifier);

    if (!targetUser) {
      throw new NotFoundException('User with this username or email was not found');
    }

    const existingMember = await this.groupsRepository.findMember(
      groupId,
      targetUser.id,
    );
    if (existingMember) {
      throw new ConflictException('User is already a member of this group');
    }

    const existingInvite = await this.groupsRepository.findPendingDirectInvite(
      groupId,
      targetUser.id,
    );
    if (existingInvite) {
      throw new ConflictException('An invite has already been sent to this user');
    }

    const invite = await this.groupsRepository.createInvite({
      groupId,
      createdById: actorId,
      invitedUserId: targetUser.id,
    });

    await this.notificationsService.create({
      userId: targetUser.id,
      type: 'group_invite',
      title: `Запрошення до групи "${group.name}"`,
      body: `Вас запросили приєднатися до приватної групи "${group.name}".`,
      entityId: invite.id,
    });

    return invite;
  }

  async getGroupInvites(groupId: string, actorId: string) {
    await this.assertAdminOrOwner(groupId, actorId);
    return this.groupsRepository.findGroupInvites(groupId);
  }

  async revokeInvite(groupId: string, actorId: string, inviteId: string) {
    await this.assertAdminOrOwner(groupId, actorId);

    const invite = await this.groupsRepository.findInviteById(inviteId);
    if (!invite || invite.groupId !== groupId) {
      throw new NotFoundException('Invite not found');
    }

    return this.groupsRepository.updateInviteStatus(inviteId, 'revoked');
  }

  async previewInviteByCode(code: string) {
    const invite = await this.groupsRepository.findInviteByCode(code);
    if (!invite) {
      throw new NotFoundException('Invite link not found');
    }

    const isExpired = invite.expiresAt ? invite.expiresAt < new Date() : false;
    const isLimitReached =
      invite.maxUses !== null && invite.usesCount >= invite.maxUses;
    const isValid = invite.status === 'pending' && !isExpired && !isLimitReached;

    const group = await this.groupsRepository.findGroupById(invite.groupId);
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    const memberCount = await this.groupsRepository.countMembers(group.id);

    return {
      code: invite.code,
      isValid,
      status: invite.status,
      expiresAt: invite.expiresAt,
      group: {
        id: group.id,
        name: group.name,
        description: group.description,
        avatarUrl: group.avatarUrl,
        memberCount,
      },
    };
  }

  async joinByInviteCode(code: string, userId: string) {
    const invite = await this.groupsRepository.findInviteByCode(code);
    if (!invite) {
      throw new NotFoundException('Invite link not found');
    }

    if (invite.status !== 'pending') {
      throw new BadRequestException('This invite is no longer valid');
    }

    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new BadRequestException('Invite has expired');
    }

    if (invite.maxUses !== null && invite.usesCount >= invite.maxUses) {
      throw new BadRequestException('Invite usage limit has been reached');
    }

    const existingMember = await this.groupsRepository.findMember(
      invite.groupId,
      userId,
    );
    if (existingMember) {
      return this.getGroupById(invite.groupId, userId);
    }

    await this.groupsRepository.addMember(invite.groupId, userId, 'member');
    await this.groupsRepository.incrementInviteUses(invite.id);

    return this.getGroupById(invite.groupId, userId);
  }

  async getMyDirectInvites(userId: string) {
    return this.groupsRepository.findPendingDirectInvitesForUser(userId);
  }

  async respondToDirectInvite(
    inviteId: string,
    userId: string,
    action: 'accept' | 'decline',
  ) {
    const invite = await this.groupsRepository.findInviteById(inviteId);
    if (!invite || invite.invitedUserId !== userId) {
      throw new NotFoundException('Invite not found');
    }

    if (invite.status !== 'pending') {
      throw new BadRequestException('This invite has already been processed');
    }

    if (invite.expiresAt && invite.expiresAt < new Date()) {
      throw new BadRequestException('Invite has expired');
    }

    if (action === 'decline') {
      await this.groupsRepository.updateInviteStatus(invite.id, 'declined');
      return { status: 'declined' };
    }

    const existingMember = await this.groupsRepository.findMember(
      invite.groupId,
      userId,
    );
    if (!existingMember) {
      await this.groupsRepository.addMember(invite.groupId, userId, 'member');
    }
    await this.groupsRepository.updateInviteStatus(invite.id, 'accepted');

    return this.getGroupById(invite.groupId, userId);
  }

  // Helper methods used by EventsService
  async getUserGroupIds(userId: string): Promise<string[]> {
    return this.groupsRepository.getUserGroupIds(userId);
  }

  async getMemberRole(
    groupId: string,
    userId: string,
  ): Promise<GroupRole | null> {
    const member = await this.groupsRepository.findMember(groupId, userId);
    return member?.role ?? null;
  }

  async canUserCreateGroupEvent(
    groupId: string,
    userId: string,
  ): Promise<boolean> {
    const group = await this.groupsRepository.findGroupById(groupId);
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    const member = await this.groupsRepository.findMember(groupId, userId);
    if (!member) {
      return false;
    }

    if (group.allowMemberEvents) {
      return true;
    }

    return member.role === 'owner' || member.role === 'admin';
  }

  private async assertOwner(groupId: string, userId: string) {
    const group = await this.groupsRepository.findGroupById(groupId);
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    const member = await this.groupsRepository.findMember(groupId, userId);
    if (!member || member.role !== 'owner') {
      throw new ForbiddenException('Only the group owner can perform this action');
    }

    return group;
  }

  private async assertAdminOrOwner(groupId: string, userId: string) {
    const group = await this.groupsRepository.findGroupById(groupId);
    if (!group) {
      throw new NotFoundException('Group not found');
    }

    const member = await this.groupsRepository.findMember(groupId, userId);
    if (!member || (member.role !== 'owner' && member.role !== 'admin')) {
      throw new ForbiddenException(
        'Only a group owner or admin can perform this action',
      );
    }

    return group;
  }
}
