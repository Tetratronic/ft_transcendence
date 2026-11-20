import { GlobalRole } from '@prisma/client';
import { Type } from 'class-transformer';
import {
    IsEnum,
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Max,
    MaxLength,
    Min,
} from 'class-validator';

export class ListUsersQuery {
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    @Max(100000)
    page = 1;

    @IsOptional()
    @IsString()
    @MaxLength(100)
    search?: string;

    @IsOptional()
    @IsEnum(GlobalRole)
    role?: GlobalRole;

    @IsOptional()
    @IsIn(['active', 'banned'])
    status?: 'active' | 'banned';
}
