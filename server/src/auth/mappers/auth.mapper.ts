import { User } from '../../database/schema';

export interface AuthResponse {
  user: {
    id: string;
    username: string;
    email: string;
  };
  accessToken: string;
  refreshToken: string;
}

export class AuthMapper {
  static toAuthResponse(
    user: User,
    accessToken: string,
    refreshToken: string,
  ): AuthResponse {
    return {
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
      },
      accessToken,
      refreshToken,
    };
  }
}
