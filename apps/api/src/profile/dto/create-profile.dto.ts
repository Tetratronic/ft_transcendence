import { IsString, MaxLength, minLength, IsEmail } from "class-validator";

export class CreateProfileDto {
 
    @IsString()
    skills!: string;
    @IsString()
    bio!: string;
    @IsString()
    imageUrl!: string;
    @IsString()
    name!: string;
    @IsString()
    lastName!: string;
    @IsEmail()
    email!: string;
}
