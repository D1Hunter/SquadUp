import { AnyARecord } from "dns";
import { RegisterUserDto } from "../dto/register-user.dto";
import { User } from "../../database/schema";

class RegisterUserMapper {
    fromFrontToController(dto: RegisterUserDto): RegisterUserDto {
        return {
            username: dto.username,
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

export const registerUserMapper = new RegisterUserMapper();