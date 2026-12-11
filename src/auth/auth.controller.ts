import { Body, Controller, HttpCode, HttpStatus, Post, UseGuards } from '@nestjs/common';
import { RegisterUserDto } from './dto/register-user.dto';
import { registerUserMapper } from './mapper/register-user.mapper';
import { AuthService } from './auth.service';
import { LoginUserDto } from './dto/login-user.dto';
import { TokenService } from './token.service';
import { loginUserMapper } from './mapper/login-user.mapper';
import { JwtRefreshGuard } from './guards/jwt-refresh-auth.guard';
import { JwtAccessGuard } from './guards/jwt-access-auth.guard';
import { CurrentUser } from './curreny-user.decorator';

@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService
    ) { }

    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    async register(@Body() dto: RegisterUserDto) {
        dto = registerUserMapper.fromFrontToController(dto);
        const { user, accessToken, refreshToken } = await this.authService.register(dto);
        return registerUserMapper.fromControllerToFront(user, accessToken, refreshToken);
    }

    @Post('login')
    @HttpCode(HttpStatus.OK)
    async login(@Body() dto: LoginUserDto) {
        dto = loginUserMapper.fromFrontToController(dto);
        const { user, accessToken, refreshToken } = await this.authService.login(dto);
        return loginUserMapper.fromControllerToFront(user, accessToken, refreshToken);
    }

    @Post('refresh')
    @HttpCode(HttpStatus.OK)
    @UseGuards(JwtRefreshGuard)
    async refresh(@CurrentUser('userId') userId: string,
        @CurrentUser('refreshToken') refreshToken: string,) {
        const { user, accessToken: aToken, refreshToken: rToken } = await this.authService.refresh(
            userId,
            refreshToken,
        );
        return loginUserMapper.fromControllerToFront(user, aToken, rToken);
    }

    @Post('logout')
    @HttpCode(HttpStatus.NO_CONTENT)
    @UseGuards(JwtAccessGuard)
    async logout(
        @CurrentUser('userId') userId: string
    ) {
         await this.authService.logout(userId);
    }
}
