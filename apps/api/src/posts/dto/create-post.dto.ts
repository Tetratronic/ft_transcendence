import { IsNotEmpty, IsOptional, IsString, MaxLength, MinLength } from "class-validator";

export class CreatePostDto {

    @IsString() @MinLength(3) @MaxLength(200)
    title!: string;

    @IsString() @IsNotEmpty() @MaxLength(50000)
    content!: string;

    @IsOptional() @IsString()
    imageUrl?: string;

    @IsString()
    categoryId!: string;
}