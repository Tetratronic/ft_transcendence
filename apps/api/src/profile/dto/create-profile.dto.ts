import { IsString, MaxLength, minLength, IsEmail } from "class-validator";

export class CreateProfileDto {
 
    @IsString()
     @MaxLength(100)
    skills: string | undefined;
    @MaxLength(1000)
    bio: string | undefined;
    @MaxLength(1000)
    imageUrl: string | undefined;
    @IsString()
    @MaxLength(40)
    name!: string;
    @IsString()
    @MaxLength(40)
    lastName: string | undefined;
    @IsEmail()
    @MaxLength(40)
    email: string | undefined;
}
