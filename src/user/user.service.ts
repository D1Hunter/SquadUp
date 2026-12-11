import { Inject, Injectable } from '@nestjs/common';
import { UserRepository } from './user.repository';
import { USER_REPOSITORY } from './interfaces/user.repository.interface';
import type { IUserRepository } from '../user/interfaces/user.repository.interface';

@Injectable()
export class UserService {
    constructor(    @Inject(USER_REPOSITORY)
    private readonly userRepository: IUserRepository,) {}

    async getAll(){
        return this.userRepository.findMany();
    }
}
