import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class TwoFactorCodeDto {
  @IsString()
  @Matches(/^\s*(?:\d\s*){6}$/, {
    message: 'Enter a valid 6-digit authenticator code',
  })
  code: string;
}

export class DisableTwoFactorDto extends TwoFactorCodeDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password?: string;
}
