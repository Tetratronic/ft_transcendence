import { PartialType } from '@nestjs/mapped-types';
import { CreateProfileDto } from './create-profile.dto';
import { IsString, MaxLength, minLength, IsEmail } from "class-validator";

export class UpdateProfileDto  {
   
        @IsString()
        skills!: string;
        @IsString()
        bio?: string;
        @IsString()
        imageUrl?: string;
        @IsString()
        name?: string;
        @IsString()
        lastName?: string;
        @IsEmail()
        email?: string;
}
