

import { IsBoolean, IsOptional, isString, IsString, MaxLength } from "class-validator";

export class CreateTeamDto {
    
    @IsString()
    @MaxLength(40)
     name!:  string
    @IsString({each: true})
    category!: string[]  
    @MaxLength(1000)
    bio!: string; 
    @IsOptional()
    @MaxLength(100)
    image : string | undefined
    @IsString()
    country: string | undefined
    @IsString()
    ranking: string | undefined
    @IsBoolean()
    status: boolean | undefined
    @IsString()
    requirement: string | undefined

}