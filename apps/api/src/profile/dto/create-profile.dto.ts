import {
  IsArray,
  IsEmail,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
  ArrayMaxSize,
  MaxLength,
} from 'class-validator';
import { Transform } from 'class-transformer';

const trim = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateProfileDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Transform(trim)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(50)
  @Transform(trim)
  lastName!: string;

  @IsEmail()
  @MaxLength(254)
  @Transform(trim)
  email!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Transform(trim)
  bio!: string;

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

  // Full URLs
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
}