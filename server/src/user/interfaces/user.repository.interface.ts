import { QueryResult } from '@neondatabase/serverless';
import { CreateUser, User } from '../../database/schema';

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');

export interface IUserRepository {
  insert(data: CreateUser): Promise<User>;
  findOneById(id: string): Promise<User | null>;
  findOneByEmail(email: string): Promise<User | null>;
  findOneByUsername(username: string): Promise<User | null>;
  findOneByGoogleId(googleId: string): Promise<User | null>;
  findMany(limit?: number, offset?: number): Promise<User[]>;
  update(id: string, data: Partial<CreateUser>): Promise<User | null>;
  delete(id: string): Promise<QueryResult<never>>;
}
