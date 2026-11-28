import { IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

const TOTP_CODE_PATTERN = /^\s*(?:\d\s*){6}$/;
const TOTP_OR_RECOVERY_CODE_PATTERN =
  /^(?:\s*(?:\d\s*){6}|\s*(?:[2-9a-hjkmnp-zA-HJKMNP-Z][\s-]*){10})$/;

export class TwoFactorCodeDto {
  @IsString()
  @MaxLength(32)
  @Matches(TOTP_CODE_PATTERN, {
    message: 'Enter a valid 6-digit authenticator code',
  })
  code: string;
}

export class TwoFactorVerifyDto {
  @IsString()
  @MaxLength(32)
  @Matches(TOTP_OR_RECOVERY_CODE_PATTERN, {
    message: 'Enter a valid 6-digit authenticator code or recovery code',
  })
  code: string;
}

export class DisableTwoFactorDto extends TwoFactorVerifyDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password?: string;
}

export class RegenerateRecoveryCodesDto extends TwoFactorCodeDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(128)
  password?: string;
}
