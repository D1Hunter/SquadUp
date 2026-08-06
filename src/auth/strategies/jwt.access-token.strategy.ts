import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { ExtractJwt, Strategy } from "passport-jwt";
import { USER_REPOSITORY } from "../../user/interfaces/user.repository.interface";
import type { IUserRepository } from "../../user/interfaces/user.repository.interface";
import { ConfigService } from '@nestjs/config';
import { TokenPayload } from "../interfaces/token-payload.interface";

@Injectable()
export class JwtAccessTokenStrategy extends PassportStrategy(Strategy, 'jwt-access') {
    constructor(
        @Inject(USER_REPOSITORY)
        private readonly userRepository: IUserRepository,

        private readonly configService: ConfigService,
    ) {
        super({
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false,
            secretOrKey: configService.getOrThrow<string>('jwt.access_secret'),
        });
    }

    async validate(payload: TokenPayload) {
        const user = await this.userRepository.findOneById(payload.id);

        if (!user) {
            throw new UnauthorizedException();
        }

        return {
            userId: user.id
        };
    }
}