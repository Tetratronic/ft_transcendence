import { IsString, MaxLength } from "class-validator";

export class CreateTeamDto {
    @IsString()
    @MaxLength(40)
     name:  string | undefined
    @IsString()
    @MaxLength(40)
    category: string  | undefined
    @MaxLength(1000)
    bio : string | undefined
    @MaxLength(100)
    imageUrl : string | undefined
}
