import { QueryResult } from '@neondatabase/serverless';
import { CreateToken, Token } from '../../database/schema';

export interface ITokenRepository {
    insert(dto: CreateToken): Promise<Token>;
  
    findOneById(id: string): Promise<Token | null>;
  
    findOneByUserId(userId: string): Promise<Token | null>;
  
    update(id: string, dto: Partial<CreateToken>): Promise<Token | null>;
  
    delete(id: string): Promise<void>;
  }
  
  export const TOKEN_REPOSITORY = Symbol('TOKEN_REPOSITORY');