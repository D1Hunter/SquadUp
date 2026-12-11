import { Module } from '@nestjs/common';
import { AuthController } from './auth.controller';
import { UserModule } from '../user/user.module';
import { JwtModule } from '@nestjs/jwt';
import { ConfigService } from '@nestjs/config';
import { PassportModule } from '@nestjs/passport';
import { AuthService } from './auth.service';
import { JwtAccessTokenStrategy } from './strategies/jwt.access-token.strategy';
import { JwtRefreshTokenStrategy } from './strategies/jwt.refresh-token.strategy';
import { GoogleStrategy } from './strategies/google.strategy';
import { HashService } from './hash.service';
import { TokenService } from './token.service';
import { TOKEN_REPOSITORY } from './interfaces/token.repository.interface';
import { TokenRepository } from './token.repository';
import { DatabaseModule } from '../database/database.module';

@Module({
  imports: [
    UserModule,
    JwtModule.registerAsync({
      useFactory: () => ({}),
    }),
    PassportModule,
    DatabaseModule
  ],
  controllers: [AuthController],
  providers: [
    AuthService,
    JwtAccessTokenStrategy,
    JwtRefreshTokenStrategy,
    GoogleStrategy,
    HashService,
    TokenService,
    {
      provide: TOKEN_REPOSITORY,
      useClass: TokenRepository,
    },
  ],
  exports: [
    AuthService,
    JwtModule,
    PassportModule,
  ],
})
export class AuthModule { }
