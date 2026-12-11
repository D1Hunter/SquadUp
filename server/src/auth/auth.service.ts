import {
  ConflictException,
  HttpException,
  HttpStatus,
  Inject,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { randomBytes } from 'node:crypto';
import { RegisterUserDto } from './dto/register-user.dto';
import { USER_REPOSITORY } from '../user/interfaces/user.repository.interface';
import type { IUserRepository } from '../user/interfaces/user.repository.interface';
import { LoginUserDto } from './dto/login-user.dto';
import { HashService } from './hash.service';
import { TOKEN_REPOSITORY } from './interfaces/token.repository.interface';
import type { ITokenRepository } from './interfaces/token.repository.interface';
import { User } from '../database/schema';
import { TokenService } from './token.service';
import { GoogleUserPayload } from './strategies/google.strategy';

@Injectable()
export class AuthService {
  constructor(
    private readonly hashService: HashService,
    private readonly tokenService: TokenService,
    @Inject(USER_REPOSITORY) private readonly userRepository: IUserRepository,
    @Inject(TOKEN_REPOSITORY) private readonly tokenRepository: ITokenRepository,
  ) {}

  async register(dto: RegisterUserDto) {
    const existingByEmail = await this.userRepository.findOneByEmail(dto.email);
    if (existingByEmail) {
      throw new ConflictException('This email is already in use.');
    }

    const existingByUsername = await this.userRepository.findOneByUsername(
      dto.username,
    );
    if (existingByUsername) {
      throw new ConflictException('This username is already taken.');
    }

    const passwordHash = await this.hashService.hash(dto.password);
    const newUser = await this.userRepository.insert({
      username: dto.username,
      email: dto.email,
      password: passwordHash,
    });
    return this.issueTokens(newUser);
  }

  async login(dto: LoginUserDto) {
    const user = await this.userRepository.findOneByEmail(dto.email);
    if (!user || !user.password) {
      throw new HttpException('Incorrect data input.', HttpStatus.BAD_REQUEST);
    }

    const comparePassword = await this.hashService.compare(
      dto.password,
      user.password,
    );
    if (!comparePassword) {
      throw new HttpException('Incorrect data input.', HttpStatus.BAD_REQUEST);
    }

    return this.issueTokens(user);
  }

  async googleLogin(googleUser: GoogleUserPayload) {
    let user = await this.userRepository.findOneByGoogleId(googleUser.googleId);

    if (!user) {
      const existingByEmail = await this.userRepository.findOneByEmail(
        googleUser.email,
      );

      if (existingByEmail) {
        user =
          (await this.userRepository.update(existingByEmail.id, {
            googleId: googleUser.googleId,
            avatarUrl: existingByEmail.avatarUrl ?? googleUser.avatarUrl,
          })) ?? existingByEmail;
      } else {
        const username = await this.generateUniqueUsername(
          googleUser.displayName,
        );
        user = await this.userRepository.insert({
          username,
          email: googleUser.email,
          googleId: googleUser.googleId,
          avatarUrl: googleUser.avatarUrl,
        });
      }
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

  async refresh(userId: string, refreshToken: string) {
    await this.tokenService.validateToken(userId, refreshToken);
    const user = await this.getUserOrThrow(userId);
    return this.issueTokens(user);
  }

  async logout(userId: string): Promise<void> {
    await this.tokenService.deleteRefreshToken(userId);
  }

  private async issueTokens(user: User) {
    const tokens = await this.tokenService.generateTokens({
      id: user.id,
      email: user.email,
    });

    await this.tokenService.saveRefreshToken(user.id, tokens.refreshToken);

    return {
      user,
      accessToken: tokens.accessToken,
      refreshToken: tokens.refreshToken,
    };
  }

  private async getUserOrThrow(userId: string): Promise<User> {
    const user = await this.userRepository.findOneById(userId);
    if (!user) {
      throw new UnauthorizedException();
    }
    return user;
  }

  private async generateUniqueUsername(baseName: string): Promise<string> {
    const cleaned = baseName
      .toLowerCase()
      .replace(/[^a-z0-9_]/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_|_$/g, '')
      .slice(0, 20);

    const base = cleaned.length >= 3 ? cleaned : 'squad_user';
    let candidate = base;

    while (await this.userRepository.findOneByUsername(candidate)) {
      const suffix = randomBytes(2).toString('hex');
      candidate = `${base}_${suffix}`;
    }

    return candidate;
  }
}
