import { HttpException, HttpStatus, Inject, Injectable } from "@nestjs/common";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { RegisterUserDto } from "./dto/register-user.dto";
import { promisify } from "node:util";
import { USER_REPOSITORY } from '../user/interfaces/user.repository.interface';
import type { IUserRepository } from '../user/interfaces/user.repository.interface';

const scryptAsync = promisify(scrypt);

@Injectable()
export class AuthService {
    constructor(@Inject(USER_REPOSITORY) private readonly userRepository: IUserRepository) { }

    async register(dto: RegisterUserDto) {
        const user = await this.userRepository.findOneByEmail(dto.email);
        if (user) {
            throw new HttpException('This email is already in use.', HttpStatus.BAD_REQUEST);
        }
        const hashPassword = await this.hashPassword(dto.password);
        const newUser = await this.userRepository.insert({ ...dto, password: hashPassword });
        return newUser;
    }

    private async hashPassword(password: string): Promise<string> {
        const salt = randomBytes(16).toString('hex');

        const derivedKey = (await scryptAsync(
            password,
            salt,
            64,
        )) as Buffer;

        return `${salt}:${derivedKey.toString('hex')}`;
    }

    private async comparePasswords(
        password: string,
        storedPassword: string,
    ): Promise<boolean> {
        const [salt, hash] = storedPassword.split(':');

        const derivedKey = (await scryptAsync(
            password,
            salt,
            64,
        )) as Buffer;

        return timingSafeEqual(
            Buffer.from(hash, 'hex'),
            derivedKey,
        );
    }
}