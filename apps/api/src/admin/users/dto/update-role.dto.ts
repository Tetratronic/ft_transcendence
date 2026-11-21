import { GlobalRole } from '@prisma/client';
import { IsEnum, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateRoleDto {
    @IsEnum(GlobalRole)
    role!: GlobalRole;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    reason?: string;
}
