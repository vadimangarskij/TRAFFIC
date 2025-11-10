import { IsString, IsOptional, IsEnum, IsDecimal, IsBoolean } from 'class-validator';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum VacancyRole {
  PROMOTER = 'promoter',
  MANAGER = 'manager',
  SECURITY = 'security',
  STAFF = 'staff',
  OTHER = 'other',
}

export class CreateVacancyDto {
  @ApiProperty()
  @IsString()
  title: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ enum: VacancyRole })
  @IsEnum(VacancyRole)
  @IsOptional()
  role?: VacancyRole;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  location?: string;

  @ApiPropertyOptional()
  @IsDecimal()
  @IsOptional()
  @Type(() => Number)
  salary_min?: number;

  @ApiPropertyOptional()
  @IsDecimal()
  @IsOptional()
  @Type(() => Number)
  salary_max?: number;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  requirements?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  @Type(() => Boolean)
  is_active?: boolean = true;
}