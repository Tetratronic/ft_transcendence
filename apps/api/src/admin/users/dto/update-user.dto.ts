import {
    IsBoolean,
    IsEmail,
    IsOptional,
    IsString,
    Matches,
    MaxLength,
    MinLength,
} from 'class-validator';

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
}
