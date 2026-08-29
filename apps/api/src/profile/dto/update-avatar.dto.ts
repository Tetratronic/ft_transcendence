import { IsUrl } from "class-validator";

export class updateAvatar{
    
    @IsUrl()
    imageUrl!: string | null;
}