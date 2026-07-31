import { Inject, Injectable } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

import type { ITokenRepository } from '';
import { TOKEN_REPOSITORY } from './interfaces/token.repository.interface';

import { TokenPayload } from './interfaces/token-payload.interface';
import { TokenResponse } from './interfaces/token-response.interface';

@Injectable()
export class TokenService implements ITokenRepository {
  constructor(
    private readonly jwtService: JwtService,

    @Inject(TOKEN_REPOSITORY)
    private readonly tokenRepository: ITokenRepository,
  ) {}

  async generateTokens(
    payload: TokenPayload,
  ): Promise<TokenResponse> {
    const [accessToken, refreshToken] = await Promise.all([
      this.jwtService.signAsync(payload, {
        expiresIn: '15m',
      }),

      this.jwtService.signAsync(payload, {
        expiresIn: '30d',
      }),
    ]);

    return {
      accessToken,
      refreshToken,
    };
  }

  async saveRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<void> {
    const token = await this.tokenRepository.findOneByUserId(userId);

    if (token) {
      await this.tokenRepository.update(token, {
        refreshToken,
        lastAuthorization: new Date(),
      });

      return;
    }

    await this.tokenRepository.create({
      userId,
      refreshToken,
    });
  }

  async deleteRefreshToken(
    userId: string,
  ): Promise<void> {
    const token = await this.tokenRepository.findOneByUserId(userId);

    if (!token) {
      return;
    }

    await this.tokenRepository.delete(token.id);
  }
}