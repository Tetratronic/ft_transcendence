import { IsNotEmpty, IsOptional, IsString, maxLength, MaxLength, MinLength } from "class-validator";

export class CreatePostDto {
    @IsString()
    @MinLength(3)
    @MaxLength(200)
    title!: string;

    @IsString()
    @IsNotEmpty()
    content!: string;

    @IsOptional()
    @IsString()
    imageUrl?: string;

    @IsString()
    categoryId!: string;
}