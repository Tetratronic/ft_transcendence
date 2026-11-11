import { GlobalRole } from '@prisma/client';
import { IsEnum } from 'class-validator';

export class UpdateRoleDto {
  @IsEnum(GlobalRole)
  role: GlobalRole;
}
