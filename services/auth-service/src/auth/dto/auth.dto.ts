export class RegisterDto {
  email: string;
  password: string;
}

export class LoginDto {
  email: string;
  password: string;
}

export class RegisterRequestDto {
  email: string;
  password: string;
}

export class VerifyOtpDto {
  email: string;
  code: string;
}

export class ForgotPasswordDto {
  email: string;
}

export class ResetPasswordDto {
  email: string;
  code: string;
  newPassword: string;
}
