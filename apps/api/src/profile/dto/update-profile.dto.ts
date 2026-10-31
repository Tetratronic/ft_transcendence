import {
  IsArray,
  IsEmail,
  IsEnum,
  IsOptional,
  IsString,
  IsUrl,
  ArrayMaxSize,
  MaxLength,
  MinLength,
} from 'class-validator';
import { Transform } from 'class-transformer';
import { HackerLevel } from '@prisma/client'; // adjust to wherever your enum lives

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Transform(trim)
  name?: string;

  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(50)
  @Transform(trim)
  lastName?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  @Transform(trim)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(trim)
  bio?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  @MaxLength(2048)
  imageUrl?: string;

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  skills?: string[];

  @IsOptional()
  @IsArray()
  @ArrayMaxSize(30)
  @IsString({ each: true })
  @MaxLength(40, { each: true })
  tools?: string[];

  // Social links: full URLs
  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  @MaxLength(200)
  linkedin?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  @MaxLength(200)
  website?: string;

  @IsOptional()
  @IsUrl({ require_protocol: true, protocols: ['http', 'https'] })
  @MaxLength(200)
  blog?: string;

  // Usernames / handles
  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trim)
  github?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trim)
  twitter?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trim)
  discord?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trim)
  hackthebox?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trim)
  tryhackme?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  @Transform(trim)
  ctftime?: string;

  @IsOptional()
  @IsEnum(HackerLevel)
  level?: HackerLevel;
}