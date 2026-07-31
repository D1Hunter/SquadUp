import { QueryResult } from '@neondatabase/serverless';
import { CreateToken, Token } from '../../database/schema';

export interface ITokenRepository {
    create(dto: CreateToken): Promise<Token>;
  
    findOneById(id: string): Promise<Token | null>;
  
    findOneByUserId(userId: string): Promise<Token | null>;
  
    update(id: string, dto: Partial<CreateToken>): Promise<Token>;
  
    delete(id: string): Promise<QueryResult<never>>;
  }
  
  export const TOKEN_REPOSITORY = Symbol('TOKEN_REPOSITORY');