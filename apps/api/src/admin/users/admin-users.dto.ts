import { GlobalRole } from '@prisma/client';
import { Type } from 'class-transformer';
import {
    IsBoolean,
    IsEmail,
    IsEnum,
    IsIn,
    IsInt,
    IsOptional,
    IsString,
    Matches,
    Max,
    MaxLength,
    Min,
    MinLength,
} from 'class-validator';

export class CreateUserDto {
    @IsEmail()
    @MaxLength(320)
    email!: string;

    @IsString()
    @MinLength(3)
    @MaxLength(32)
    @Matches(/^[a-zA-Z0-9_-]+$/, {
        message: 'username may contain only letters, numbers, underscores, and hyphens',
    })
    username!: string;

    @IsString()
    @MinLength(12)
    @MaxLength(128)
    password!: string;

    @IsOptional()
    @IsEnum(GlobalRole)
    role?: GlobalRole;

    @IsOptional()
    @IsBoolean()
    emailVerified?: boolean;
}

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

export class UpdateUserDto {
    @IsOptional()
    @IsString()
    @MinLength(3)
    @MaxLength(32)
    @Matches(/^[a-zA-Z0-9_-]+$/, {
        message: 'username may contain only letters, numbers, underscores, and hyphens',
    })
    username?: string;

    @IsOptional()
    @IsEmail()
    @MaxLength(320)
    email?: string;

    @IsOptional()
    @IsBoolean()
    emailVerified?: boolean;

    @IsOptional()
    @IsString()
    @MaxLength(80)
    name?: string;

    @IsOptional()
    @IsString()
    @MaxLength(80)
    lastName?: string;

    @IsOptional()
    @IsString()
    @MaxLength(160)
    headline?: string;

    @IsOptional()
    @IsString()
    @MaxLength(80)
    country?: string;

    @IsOptional()
    @IsString()
    @MaxLength(1000)
    bio?: string;

    @IsOptional()
    @IsString()
    @MinLength(12)
    @MaxLength(128)
    password?: string;
}

export class UpdateBanDto {
    @IsBoolean()
    banned!: boolean;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    reason?: string;
}

export class UpdateRoleDto {
    @IsEnum(GlobalRole)
    role!: GlobalRole;
}
