import { Inject, Injectable } from "@nestjs/common";
import { NeonDatabase } from "drizzle-orm/neon-serverless";
import { DRIZZLE } from "../database/database.module";
import { CreateToken, Token, tokens } from "../database/schema";
import { eq } from "drizzle-orm";
import { ITokenRepository } from "./interfaces/token.repository.interface";

@Injectable()
export class TokenRepository implements ITokenRepository {
    constructor(
        @Inject(DRIZZLE)
        private readonly db: NeonDatabase,
    ) { }

    async insert(dto: CreateToken): Promise<Token> {
        const [createdToken] = await this.db
            .insert(tokens)
            .values(dto)
            .returning();

        return createdToken;
    }

    async findOneById(
        id: string,
    ): Promise<Token | null> {
        const [token] = await this.db
            .select()
            .from(tokens)
            .where(eq(tokens.id, id));

        return token ?? null;
    }

    async findOneByUserId(
        userId: string,
    ): Promise<Token | null> {
        const token = await this.db
            .select()
            .from(tokens)
            .where(eq(tokens.userId, userId));

        return token[0] ?? null;
    }

    async update(
        id: string,
        token: Partial<CreateToken>,
      ): Promise<Token | null> {
        const [updatedToken] = await this.db
          .update(tokens)
          .set(token)
          .where(eq(tokens.id, id))
          .returning();
    
        return updatedToken ?? null;
      }
    
      async delete(
        id: string,
      ): Promise<void> {
        await this.db
          .delete(tokens)
          .where(eq(tokens.id, id));
      }
}