import { IsBoolean, isString, IsString, MaxLength } from "class-validator";

export class CreateTeamDto {
    @IsString()
    @MaxLength(40)
     name!:  string
    @IsString()
    @MaxLength(40)
    category!: string[]  
    @MaxLength(1000)
    bio!: string; 
    @MaxLength(100)
    imageUrl : string | undefined
    @IsBoolean()
    status: boolean | undefined
    @IsString()
    country: string | undefined
     
    ranking: string | undefined
    
    requirement: string | undefined
    
}
