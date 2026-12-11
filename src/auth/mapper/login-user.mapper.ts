import { User } from "../../database/schema";
import { LoginUserDto } from "../dto/login-user.dto"

class LoginUserMapper {
    fromFrontToController(dto: LoginUserDto): LoginUserDto {
        return {
            email: dto.email,
            password: dto.password
        }
    }
    fromControllerToFront(dto: User, accessToken: string, refreshToken: string) {
        return {
            user: {
                id: dto.id,
                email: dto.email
            },
            accessToken: accessToken,
            refreshToken: refreshToken
        }
    }
}

export const loginUserMapper = new LoginUserMapper();