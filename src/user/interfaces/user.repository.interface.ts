import { QueryResult } from "@neondatabase/serverless";
import { User } from "../../database/schema";
import { CreateUserDto } from "../dto/create-user.dto";

export interface IUserRepository {
    insert(dto: CreateUserDto): Promise<User>;
    findOneById(id: string): Promise<User | null>;
    findMany(): Promise<User[]>;
    update(id: string, dto: User): Promise<User>
    delete(id: string): Promise<QueryResult<never>>
}