import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

@Injectable()
export class OptionalJwtAccessGuard extends AuthGuard('jwt-access') {
  handleRequest<TUser = any>(_err: unknown, user: unknown): TUser {
    return (user || null) as TUser;
  }
}
