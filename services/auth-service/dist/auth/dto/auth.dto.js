"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.ResetPasswordDto = exports.ForgotPasswordDto = exports.VerifyOtpDto = exports.RegisterRequestDto = exports.LoginDto = exports.RegisterDto = void 0;
class RegisterDto {
    email;
    password;
}
exports.RegisterDto = RegisterDto;
class LoginDto {
    email;
    password;
}
exports.LoginDto = LoginDto;
class RegisterRequestDto {
    email;
    password;
}
exports.RegisterRequestDto = RegisterRequestDto;
class VerifyOtpDto {
    email;
    code;
}
exports.VerifyOtpDto = VerifyOtpDto;
class ForgotPasswordDto {
    email;
}
exports.ForgotPasswordDto = ForgotPasswordDto;
class ResetPasswordDto {
    email;
    code;
    newPassword;
}
exports.ResetPasswordDto = ResetPasswordDto;
//# sourceMappingURL=auth.dto.js.map