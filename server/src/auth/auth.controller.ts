import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { Request, Response } from 'express';
import { RegisterUserDto } from './dto/register-user.dto';
import { registerUserMapper } from './mapper/register-user.mapper';
import { AuthService } from './auth.service';
import { LoginUserDto } from './dto/login-user.dto';
import { loginUserMapper } from './mapper/login-user.mapper';
import { JwtRefreshGuard } from './guards/jwt-refresh-auth.guard';
import { JwtAccessGuard } from './guards/jwt-access-auth.guard';
import { GoogleAuthGuard } from './guards/google-auth.guard';
import { CurrentUser } from './curreny-user.decorator';
import type { GoogleUserPayload } from './strategies/google.strategy';

@Controller('auth')
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly configService: ConfigService,
  ) {}

  @Post('register')
  @HttpCode(HttpStatus.CREATED)
  async register(@Body() dto: RegisterUserDto) {
    dto = registerUserMapper.fromFrontToController(dto);
    const { user, accessToken, refreshToken } =
      await this.authService.register(dto);
    return registerUserMapper.fromControllerToFront(
      user,
      accessToken,
      refreshToken,
    );
  }

  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(@Body() dto: LoginUserDto) {
    dto = loginUserMapper.fromFrontToController(dto);
    const { user, accessToken, refreshToken } =
      await this.authService.login(dto);
    return loginUserMapper.fromControllerToFront(
      user,
      accessToken,
      refreshToken,
    );
  }

  @Get('google')
  @UseGuards(GoogleAuthGuard)
  googleAuth() {
    // Guard redirects to Google OAuth consent screen
  }

  @Get('google/callback')
  @UseGuards(GoogleAuthGuard)
  async googleCallback(
    @Req() req: Request & { user: GoogleUserPayload },
    @Res() res: Response,
  ) {
    const { accessToken, refreshToken } = await this.authService.googleLogin(
      req.user,
    );
    const clientUrl =
      this.configService.get<string>('app.clientUrl') ??
      'http://localhost:5173';
    const params = new URLSearchParams({ accessToken, refreshToken });
    res.redirect(`${clientUrl}/auth/callback?${params.toString()}`);
  }

  @Post('refresh')
  @HttpCode(HttpStatus.OK)
  @UseGuards(JwtRefreshGuard)
  async refresh(
    @CurrentUser('userId') userId: string,
    @CurrentUser('refreshToken') refreshToken: string,
  ) {
    const {
      user,
      accessToken: aToken,
      refreshToken: rToken,
    } = await this.authService.refresh(userId, refreshToken);
    return loginUserMapper.fromControllerToFront(user, aToken, rToken);
  }

  @Post('logout')
  @HttpCode(HttpStatus.NO_CONTENT)
  @UseGuards(JwtAccessGuard)
  async logout(@CurrentUser('userId') userId: string) {
    await this.authService.logout(userId);
  }
}
