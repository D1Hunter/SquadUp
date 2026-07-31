import { Inject, Injectable } from "@nestjs/common";
import { NeonDatabase } from "drizzle-orm/neon-serverless";
import * as schema from "../database/schema"
import { CreateUserDto } from "./dto/create-user.dto";
import { eq } from 'drizzle-orm';
import { IUserRepository } from "./interfaces/user.repository.interface";
import { User } from "../database/schema";
import { DRIZZLE } from "../database/database.module";

@Injectable()
export class UserRepository implements IUserRepository{
  constructor(
    @Inject(DRIZZLE)
    private readonly db: NeonDatabase,
  ) { }
  async insert(dto: CreateUserDto):Promise<User> {
    const [createdUser] = await this.db.insert(schema.users).values(dto).returning();
    return createdUser;
  }

  async findOneById(id: string): Promise<User | null> {
    const users = await this.db.select().from(schema.users).where(eq(schema.users.id, id));
    return users[0] ?? null;
  }

  async findOneByEmail(email: string): Promise<User | null> {
    const users = await this.db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email,email));
    return users[0] ?? null;
  }

  async findMany(limit: number = 10, offset: number = 0): Promise<User[]> {
    return this.db.select().from(schema.users).limit(limit).offset(offset);
  }
  
  async update(id: string, dto: User): Promise<User> {
    const [updatedUser] = await this.db
      .update(schema.users)
      .set({
        ...dto,
        updatedAt: new Date(),
      })
      .where(eq(schema.users.id, id))
      .returning();
    return updatedUser ?? null;
  }
  async delete(id: string) {
    return this.db.delete(schema.users).where(eq(schema.users.id, id));
  }
}