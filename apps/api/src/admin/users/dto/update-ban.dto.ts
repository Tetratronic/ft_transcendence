import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class UpdateBanDto {
    @IsBoolean()
    banned!: boolean;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    reason?: string;
}
