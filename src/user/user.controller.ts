import { Get, Post } from '@nestjs/common';
import { Controller } from '@nestjs/common';
import { UserService } from './user.service';

@Controller('users')
export class UserController {
    constructor(private readonly userService: UserService) {}

    @Get()
    async getAll(){
        return this.userService.getAll();
    }
}
