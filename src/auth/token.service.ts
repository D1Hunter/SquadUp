import { Inject, Injectable, UnauthorizedException } from '@nestjs/common';
import { JwtService, JwtSignOptions } from '@nestjs/jwt';

import type { ITokenRepository } from './interfaces/token.repository.interface';
import { TOKEN_REPOSITORY } from './interfaces/token.repository.interface';

import { TokenPayload } from './interfaces/token-payload.interface';
import { TokenResponse } from './interfaces/token-response.interface';
import { ConfigService } from '@nestjs/config';
import { HashService } from './hash.service';

@Injectable()
export class TokenService {
  constructor(
    private readonly hashService: HashService,
    private readonly jwtService: JwtService,
    private readonly configService: ConfigService,

    @Inject(TOKEN_REPOSITORY)
    private readonly tokenRepository: ITokenRepository,
  ) { }

  async generateTokens(
    payload: TokenPayload,
  ): Promise<TokenResponse> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('jwt.access_secret'),
        expiresIn: `${this.configService.getOrThrow<number>('jwt.access_expiresInMs')}ms`
      }),

      this.jwtService.signAsync(payload, {
        secret: this.configService.getOrThrow<string>('jwt.refresh_secret'),
        expiresIn: `${this.configService.getOrThrow<number>('jwt.refresh_expiresInMs')}ms`,
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }

  async validateToken(
    userId: string,
    refreshToken: string,
  ) {
    const token = await this.tokenRepository.findOneByUserId(userId);

    if (!token) {
      throw new UnauthorizedException();
    }

    const isValid = await this.hashService.compare(
      refreshToken,
      token.refreshToken,
    );

    if (!isValid) {
      throw new UnauthorizedException();
    }
  }

  async saveRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<void> {
    const token = await this.tokenRepository.findOneByUserId(userId);

    if (token) {
      await this.tokenRepository.update(token.id, {
        refreshToken: await this.hashService.hash(refreshToken),
        updatedAt: new Date(),
      });

      return;
    }

    await this.tokenRepository.insert({
      userId,
      refreshToken: await this.hashService.hash(refreshToken),
    });
  }

  async deleteRefreshToken(
    userId: string,
  ): Promise<void> {
    console.log(userId);
    const token = await this.tokenRepository.findOneByUserId(userId);


    if (!token) {
      return;
    }

    await this.tokenRepository.delete(token.id);
  }
}