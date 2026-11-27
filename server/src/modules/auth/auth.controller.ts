import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import type { Request } from 'express';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard.js';
import type { AuthRequest } from '../../common/guards/jwt-auth.guard.js';
import {
  emailLoginSchema,
  emailOnlySchema,
  emailSignupSchema,
  phoneCodeSchema,
  phoneOnlySchema,
  phonePasswordSchema,
  phoneResetPasswordSchema,
  phoneSignupVerifySchema,
  refreshSchema,
  resetPasswordSchema,
  linkEmailVerifySchema,
  verifyEmailSchema,
  updateProfileSchema,
} from './dto/auth.schemas.js';
import type {
  EmailLogin,
  EmailOnly,
  EmailSignup,
  LinkEmailVerify,
  PhoneCode,
  PhoneOnly,
  PhonePassword,
  PhoneResetPassword,
  PhoneSignupVerify,
  Refresh,
  ResetPassword,
  VerifyEmail,
} from './dto/auth.schemas.js';
import { AuthService } from './auth.service.js';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe.js';
import { ApiPolicy } from '../../common/api-policy/api-policy.js';
import { clientIp } from '../../common/api-policy/request-identity.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly auth: AuthService) {}

  @Post('email/signup')
  @ApiPolicy('guest', 'auth-send')
  @HttpCode(HttpStatus.ACCEPTED)
  signupEmail(
    @Body(new ZodValidationPipe(emailSignupSchema)) body: EmailSignup,
    @Req() req: Request,
  ) {
    return this.auth.signupEmail(
      body.email,
      body.password,
      clientIp(req),
    );
  }

  @Post('email/resend-verification')
  @ApiPolicy('guest', 'auth-send')
  @HttpCode(HttpStatus.ACCEPTED)
  resendEmail(
    @Body(new ZodValidationPipe(emailOnlySchema)) body: EmailOnly,
    @Req() req: Request,
  ) {
    return this.auth.resendEmailVerification(body.email, clientIp(req));
  }

  @Post('email/verify')
  @ApiPolicy('guest', 'auth-verify')
  verifyEmail(
    @Body(new ZodValidationPipe(verifyEmailSchema)) body: VerifyEmail,
    @Req() req: Request,
  ) {
    return this.auth.verifyEmail(
      body.email,
      body.code,
      body.password,
      clientIp(req),
    );
  }

  @Post('email/login')
  @ApiPolicy('guest', 'auth-verify')
  @HttpCode(HttpStatus.OK)
  async loginEmail(
    @Body(new ZodValidationPipe(emailLoginSchema)) body: EmailLogin,
    @Req() req: Request,
  ) {
    const result = await this.auth.loginEmail(body.email, body.password, clientIp(req));
    (req as AuthRequest).authUserId = result.user.id;
    return result;
  }

  @Post('email/forgot-password')
  @ApiPolicy('guest', 'auth-send')
  @HttpCode(HttpStatus.ACCEPTED)
  forgotPassword(
    @Body(new ZodValidationPipe(emailOnlySchema)) body: EmailOnly,
    @Req() req: Request,
  ) {
    return this.auth.forgotPassword(body.email, clientIp(req));
  }

  @Post('email/reset-password')
  @ApiPolicy('guest', 'auth-verify')
  resetPassword(
    @Body(new ZodValidationPipe(resetPasswordSchema)) body: ResetPassword,
    @Req() req: Request,
  ) {
    return this.auth.resetPassword(
      body.email,
      body.code,
      body.password,
      clientIp(req),
    );
  }

  @Post('phone/request-otp')
  @ApiPolicy('guest', 'auth-send')
  @HttpCode(HttpStatus.ACCEPTED)
  requestPhone(
    @Body(new ZodValidationPipe(phoneOnlySchema)) body: PhoneOnly,
    @Req() req: Request,
  ) {
    return this.auth.requestPhone(body.phone, clientIp(req));
  }

  @Post('phone/verify-otp')
  @ApiPolicy('guest', 'auth-verify')
  @HttpCode(HttpStatus.OK)
  verifyPhone(
    @Body(new ZodValidationPipe(phoneCodeSchema)) body: PhoneCode,
    @Req() req: Request,
  ) {
    return this.auth.verifyPhone(body.phone, body.code, clientIp(req));
  }

  @Post('customer/phone/signup')
  @ApiPolicy('guest', 'auth-send')
  @HttpCode(HttpStatus.ACCEPTED)
  requestCustomerSignup(
    @Body(new ZodValidationPipe(phoneOnlySchema)) body: PhoneOnly,
    @Req() req: Request,
  ) {
    return this.auth.requestCustomerPhoneSignup(body.phone, clientIp(req));
  }

  @Post('customer/phone/signup/verify')
  @ApiPolicy('guest', 'auth-verify')
  @HttpCode(HttpStatus.OK)
  verifyCustomerSignup(
    @Body(new ZodValidationPipe(phoneSignupVerifySchema)) body: PhoneSignupVerify,
    @Req() req: Request,
  ) {
    return this.auth.verifyCustomerPhoneSignup(
      body.phone, body.name, body.password, body.code, clientIp(req),
    );
  }

  @Post('customer/phone/login')
  @ApiPolicy('guest', 'auth-verify')
  @HttpCode(HttpStatus.OK)
  async loginCustomerPhone(
    @Body(new ZodValidationPipe(phonePasswordSchema)) body: PhonePassword,
    @Req() req: Request,
  ) {
    const result = await this.auth.loginCustomerPhone(body.phone, body.password, clientIp(req));
    (req as AuthRequest).authUserId = result.user.id;
    return result;
  }

  @Post('customer/phone/login/request-otp')
  @ApiPolicy('guest', 'auth-send')
  @HttpCode(HttpStatus.ACCEPTED)
  requestCustomerLoginCode(
    @Body(new ZodValidationPipe(phoneOnlySchema)) body: PhoneOnly,
    @Req() req: Request,
  ) {
    return this.auth.requestCustomerPhoneCode(body.phone, clientIp(req), 'login');
  }

  @Post('customer/phone/login/verify-otp')
  @ApiPolicy('guest', 'auth-verify')
  @HttpCode(HttpStatus.OK)
  async verifyCustomerLoginCode(
    @Body(new ZodValidationPipe(phoneCodeSchema)) body: PhoneCode,
    @Req() req: Request,
  ) {
    const result = await this.auth.verifyCustomerPhoneCode(body.phone, body.code, clientIp(req));
    (req as AuthRequest).authUserId = result.user.id;
    return result;
  }

  @Post('customer/phone/forgot-password')
  @ApiPolicy('guest', 'auth-send')
  @HttpCode(HttpStatus.ACCEPTED)
  requestCustomerPasswordReset(
    @Body(new ZodValidationPipe(phoneOnlySchema)) body: PhoneOnly,
    @Req() req: Request,
  ) {
    return this.auth.requestCustomerPhoneCode(body.phone, clientIp(req), 'reset');
  }

  @Post('customer/phone/reset-password')
  @ApiPolicy('guest', 'auth-verify')
  @HttpCode(HttpStatus.OK)
  resetCustomerPassword(
    @Body(new ZodValidationPipe(phoneResetPasswordSchema)) body: PhoneResetPassword,
    @Req() req: Request,
  ) {
    return this.auth.resetCustomerPhonePassword(body.phone, body.code, body.password, clientIp(req));
  }

  @Post('link/email/request')
  @ApiPolicy('authenticated', 'auth-send')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.ACCEPTED)
  requestLinkEmail(
    @Body(new ZodValidationPipe(emailOnlySchema)) body: EmailOnly,
    @Req() req: AuthRequest,
  ) {
    return this.auth.requestLinkEmail(
      req.authUserId,
      body.email,
      clientIp(req),
    );
  }

  @Post('link/email/verify')
  @ApiPolicy('authenticated', 'auth-verify')
  @UseGuards(JwtAuthGuard)
  verifyLinkEmail(
    @Body(new ZodValidationPipe(linkEmailVerifySchema)) body: LinkEmailVerify,
    @Req() req: AuthRequest,
  ) {
    return this.auth.verifyLinkEmail(
      req.authUserId,
      body.email,
      body.code,
      body.password,
      clientIp(req),
    );
  }

  @Post('link/phone/request')
  @ApiPolicy('authenticated', 'auth-send')
  @UseGuards(JwtAuthGuard)
  @HttpCode(HttpStatus.ACCEPTED)
  requestLinkPhone(
    @Body(new ZodValidationPipe(phoneOnlySchema)) body: PhoneOnly,
    @Req() req: AuthRequest,
  ) {
    return this.auth.requestLinkPhone(
      req.authUserId,
      body.phone,
      clientIp(req),
    );
  }

  @Post('link/phone/verify')
  @ApiPolicy('authenticated', 'auth-verify')
  @UseGuards(JwtAuthGuard)
  verifyLinkPhone(
    @Body(new ZodValidationPipe(phoneCodeSchema)) body: PhoneCode,
    @Req() req: AuthRequest,
  ) {
    return this.auth.verifyLinkPhone(
      req.authUserId,
      body.phone,
      body.code,
      clientIp(req),
    );
  }

  @Post('token/refresh')
  @ApiPolicy('guest', 'auth-session')
  @HttpCode(HttpStatus.OK)
  refresh(@Body(new ZodValidationPipe(refreshSchema)) body: Refresh) {
    return this.auth.refresh(body.refreshToken);
  }

  @Post('logout')
  @ApiPolicy('guest', 'auth-session')
  @HttpCode(HttpStatus.OK)
  logout(@Body(new ZodValidationPipe(refreshSchema)) body: Refresh) {
    return this.auth.logout(body.refreshToken);
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: AuthRequest) {
    return this.auth.me(req.authUserId);
  }

  @Patch('me')
  @UseGuards(JwtAuthGuard)
  updateProfile(
    @Req() req: AuthRequest,
    @Body(new ZodValidationPipe(updateProfileSchema)) body: { name: string },
  ) {
    return this.auth.updateProfile(req.authUserId, body.name);
  }
}
