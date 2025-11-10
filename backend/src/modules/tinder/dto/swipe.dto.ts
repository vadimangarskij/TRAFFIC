import { IsUUID, IsEnum, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export enum SwipeAction {
  LIKE = 'like',
  PASS = 'pass',
}

export class SwipeDto {
  @ApiProperty()
  @IsUUID()
  receiver_id: string;

  @ApiProperty({ enum: SwipeAction })
  @IsEnum(SwipeAction)
  action: SwipeAction;
}

export class GetMatchesDto {
  @ApiPropertyOptional()
  @IsUUID()
  @IsOptional()
  user_id?: string;

  @ApiPropertyOptional()
  @IsEnum(['mutual', 'all'])
  @IsOptional()
  type?: 'mutual' | 'all' = 'mutual';
}