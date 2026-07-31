import { AnyARecord } from "dns";
import { RegisterUserDto } from "../dto/register-user.dto";
import { User } from "../../database/schema";

class RegisterUserMapper {
    fromFrontToController(dto: RegisterUserDto): RegisterUserDto {
        return {
            username: dto.username,
            email:dto.email,
            password: dto.password
        }
    }
    fromControllerToFront(dto:User,token:string){
        return {
            user:{
                id: dto.id,
                email:dto.email
                
            },
            token:token
        }
    }
}

export const registerUserMapper = new RegisterUserMapper();