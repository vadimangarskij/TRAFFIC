import { PartialType } from '@nestjs/swagger';
import { CreateUserDto, UserRole } from './create-user.dto';

export class UpdateUserDto extends PartialType(CreateUserDto) {
  @ApiPropertyOptional({ enum: UserRole })
  role?: UserRole;
}