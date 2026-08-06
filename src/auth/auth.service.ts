import { HttpException, HttpStatus, Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { RegisterUserDto } from "./dto/register-user.dto";
import { promisify } from "node:util";
import { USER_REPOSITORY } from '../user/interfaces/user.repository.interface';
import type { IUserRepository } from '../user/interfaces/user.repository.interface';
import { LoginUserDto } from "./dto/login-user.dto";
import { HashService } from "./hash.service";
import { TOKEN_REPOSITORY } from "./interfaces/token.repository.interface";
import type { ITokenRepository } from "./interfaces/token.repository.interface";
import { User } from "../database/schema";
import { TokenService } from "./token.service";

const scryptAsync = promisify(scrypt);

@Injectable()
export class AuthService {
    constructor(
        private readonly hashService: HashService,
        private readonly tokenService: TokenService,
        @Inject(USER_REPOSITORY) private readonly userRepository: IUserRepository,
        @Inject(TOKEN_REPOSITORY) private readonly tokenRepository: ITokenRepository) { }

    async register(dto: RegisterUserDto) {
        const user = await this.userRepository.findOneByEmail(dto.email);
        if (user) {
            throw new HttpException('This email is already in use.', HttpStatus.BAD_REQUEST);
        }
        const passwordHash = await this.hashService.hash(dto.password);
        const newUser = await this.userRepository.insert({ ...dto, password: passwordHash });
        return this.issueTokens(newUser);
    }

    async login(dto: LoginUserDto) {
        const user = await this.userRepository.findOneByEmail(dto.email);
        if (!user) {
            throw new HttpException('Incorrect data input.', HttpStatus.BAD_REQUEST);
        }
        const comparePassword = await this.hashService.compare(dto.password, user.password);
        if (!comparePassword) {
            throw new HttpException('Incorrect data input.', HttpStatus.BAD_REQUEST);
        }
        return this.issueTokens(user);
    }

    async auth(userId: string) {
        const user = await this.userRepository.findOneById(userId);
        if (!user) {
            throw new HttpException('Incorrect data input.', HttpStatus.BAD_REQUEST);
        }
        return user;
    }

    async refresh(
        userId: string,
        refreshToken: string,
    ) {
        await this.tokenService.validateToken(
            userId,
            refreshToken,
        );

        const user = await this.getUserOrThrow(userId);

        return this.issueTokens(user);
    }

    async logout(userId: string): Promise<void> {
        await this.tokenService.deleteRefreshToken(userId);
    }

    private async issueTokens(
        user: User,
    ) {
        const tokens = await this.tokenService.generateTokens({
            id: user.id,
            email: user.email,
        });

        await this.tokenService.saveRefreshToken(
            user.id,
            tokens.refreshToken,
        );

        return {
            user,
            accessToken: tokens.accessToken,
            refreshToken: tokens.refreshToken,
        };
    }

     private async getUserOrThrow(
        userId: string,
    ): Promise<User> {
        const user = await this.userRepository.findOneById(userId);

        if (!user) {
            throw new UnauthorizedException();
        }

        return user;
    }
}