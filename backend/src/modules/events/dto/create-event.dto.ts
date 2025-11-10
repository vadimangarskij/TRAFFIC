import { IsString, IsOptional, IsDecimal, IsInt, IsEnum, IsObject, IsDateString } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';

export enum EventCategory {
  CONCERT = 'concert',
  PARTY = 'party',
  SPORTS = 'sports',
  THEATER = 'theater',
  FESTIVAL = 'festival',
  CONFERENCE = 'conference',
  EXHIBITION = 'exhibition',
  OTHER = 'other',
}

export class CreateEventDto {
  @ApiProperty()
  @IsString()
  title: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: EventCategory })
  @IsEnum(EventCategory)
  @IsOptional()
  category?: EventCategory;

  @ApiProperty()
  @IsDateString()
  date: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  venue_name?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  venue_address?: string;

  @ApiPropertyOptional()
  @IsObject()
  @IsOptional()
  venue_location?: { lat: number; lng: number };

  @ApiPropertyOptional()
  @IsDecimal()
  @IsOptional()
  @Type(() => Number)
  price?: number = 0;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  @Type(() => Number)
  available_seats?: number = 0;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  @Type(() => Number)
  total_seats?: number = 0;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  image_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  video_url?: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  audio_url?: string;
}