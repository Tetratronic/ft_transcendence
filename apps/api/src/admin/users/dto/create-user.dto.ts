import { GlobalRole } from '@prisma/client';
import {
    IsBoolean,
    IsEmail,
    IsEnum,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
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
