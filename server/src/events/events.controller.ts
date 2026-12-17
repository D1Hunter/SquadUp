import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { JwtAccessGuard } from '../auth/guards/jwt-access-auth.guard';
import { OptionalJwtAccessGuard } from '../auth/guards/optional-jwt-access.guard';
import { CurrentUser } from '../auth/curreny-user.decorator';
import { EventsService } from './events.service';
import { CreateEventDto } from './dto/create-event.dto';
import { UpdateEventDto } from './dto/update-event.dto';
import { QueryEventsDto } from './dto/query-events.dto';
import { JoinEventDto } from './dto/join-event.dto';
import { ReviewParticipantDto } from './dto/review-participant.dto';

@Controller('events')
export class EventsController {
  constructor(private readonly eventsService: EventsService) {}

  @Get()
  @UseGuards(OptionalJwtAccessGuard)
  async findEvents(
    @Query() query: QueryEventsDto,
    @CurrentUser('userId') viewerId?: string,
  ) {
    return this.eventsService.findEvents(query, viewerId);
  }

  @Get('my')
  @UseGuards(JwtAccessGuard)
  async getMyEvents(@CurrentUser('userId') userId: string) {
    return this.eventsService.getMyEvents(userId);
  }

  @Post()
  @UseGuards(JwtAccessGuard)
  async createEvent(
    @CurrentUser('userId') userId: string,
    @Body() dto: CreateEventDto,
  ) {
    return this.eventsService.createEvent(userId, dto);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAccessGuard)
  async getEventById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') viewerId?: string,
  ) {
    return this.eventsService.getEventById(id, viewerId);
  }

  @Patch(':id')
  @UseGuards(JwtAccessGuard)
  async updateEvent(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateEventDto,
  ) {
    return this.eventsService.updateEvent(id, userId, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAccessGuard)
  async deleteEvent(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.eventsService.deleteEvent(id, userId);
  }

  @Post(':id/join')
  @UseGuards(JwtAccessGuard)
  async applyToEvent(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: JoinEventDto,
  ) {
    return this.eventsService.applyToEvent(id, userId, dto);
  }

  @Delete(':id/join')
  @UseGuards(JwtAccessGuard)
  async cancelParticipation(
    @CurrentUser('userId') userId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.eventsService.cancelParticipation(id, userId);
  }

  @Get(':id/participants')
  @UseGuards(OptionalJwtAccessGuard)
  async getParticipants(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser('userId') viewerId?: string,
  ) {
    return this.eventsService.getParticipants(id, viewerId);
  }

  @Patch(':id/participants/:userId')
  @UseGuards(JwtAccessGuard)
  async reviewParticipant(
    @CurrentUser('userId') organizerId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('userId', ParseUUIDPipe) participantUserId: string,
    @Body() dto: ReviewParticipantDto,
  ) {
    return this.eventsService.reviewParticipant(
      id,
      organizerId,
      participantUserId,
      dto,
    );
  }
}
