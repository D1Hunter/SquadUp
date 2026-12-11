import { Inject, Injectable } from '@nestjs/common';
import { NeonDatabase } from 'drizzle-orm/neon-serverless';
import { eq } from 'drizzle-orm';
import * as schema from '../database/schema';
import { CreateUser, User } from '../database/schema';
import { IUserRepository } from './interfaces/user.repository.interface';
import { DRIZZLE } from '../database/database.module';

@Injectable()
export class UserRepository implements IUserRepository {
  constructor(
    @Inject(DRIZZLE)
    private readonly db: NeonDatabase,
  ) {}

  async insert(data: CreateUser): Promise<User> {
    const [createdUser] = await this.db
      .insert(schema.users)
      .values(data)
      .returning();
    return createdUser;
  }

  async findOneById(id: string): Promise<User | null> {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.id, id));
    return users[0] ?? null;
  }

  async findOneByEmail(email: string): Promise<User | null> {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, email));
    return users[0] ?? null;
  }

  async findOneByUsername(username: string): Promise<User | null> {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.username, username));
    return users[0] ?? null;
  }

  async findOneByGoogleId(googleId: string): Promise<User | null> {
    const users = await this.db
      .select()
      .from(schema.users)
      .where(eq(schema.users.googleId, googleId));
    return users[0] ?? null;
  }

  async findMany(limit: number = 10, offset: number = 0): Promise<User[]> {
    return this.db.select().from(schema.users).limit(limit).offset(offset);
  }

  async update(id: string, data: Partial<CreateUser>): Promise<User | null> {
    const [updatedUser] = await this.db
      .update(schema.users)
      .set({
        ...data,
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
