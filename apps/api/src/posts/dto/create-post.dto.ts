import { IsNotEmpty, IsOptional, IsString, MaxLength, MinLength, Matches} from "class-validator";

export class CreatePostDto {

    @IsString() @IsNotEmpty() @MinLength(3) @MaxLength(200)
    title!: string;

    @IsString() @IsNotEmpty() @MaxLength(50000)
    content!: string;

    @IsOptional() @IsString()
    @Matches(/^\/uploads\/[\w.-]+$/, {
        message: 'imageUrl must be an /uploads/<filename> path returned by POST /posts/image',
    })
    imageUrl?: string;

    @IsString() @IsNotEmpty()
    categoryId!: string;
}