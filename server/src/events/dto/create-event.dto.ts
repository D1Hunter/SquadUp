import { Type } from 'class-transformer';
import {
  IsDateString,
  IsIn,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export const EVENT_CATEGORIES = [
  'sports',
  'games',
  'walks',
  'coffee',
  'party',
  'tech',
  'music',
  'travel',
  'other',
] as const;

export type EventCategory = (typeof EVENT_CATEGORIES)[number];

export const EVENT_VISIBILITIES = ['public', 'group'] as const;
export type EventVisibility = (typeof EVENT_VISIBILITIES)[number];

export class CreateEventDto {
  @IsString()
  @MinLength(3)
  @MaxLength(160)
  title: string;

  @IsString()
  @MinLength(10)
  @MaxLength(5000)
  description: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  coverUrl?: string;

  @IsIn(EVENT_CATEGORIES)
  category: EventCategory;

  @IsOptional()
  @IsIn(EVENT_VISIBILITIES)
  visibility?: EventVisibility = 'public';

  @IsOptional()
  @IsUUID()
  groupId?: string;

  @IsDateString()
  startsAt: string;

  @IsOptional()
  @IsDateString()
  endsAt?: string;

  @Type(() => Number)
  @IsInt()
  @Min(2)
  @Max(1000)
  maxParticipants: number;

  @IsString()
  @MinLength(2)
  @MaxLength(120)
  city: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  district?: string;

  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  approxLat: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  approxLng: number;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(100)
  @Max(5000)
  approxRadiusM?: number = 500;

  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  exactLat: number;

  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  exactLng: number;

  @IsString()
  @MinLength(3)
  @MaxLength(500)
  exactAddress: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  organizerContact?: string;
}
