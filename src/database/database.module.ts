import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import { Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

export const DRIZZLE = Symbol('DRIZZLE');

@Module({
    providers: [{
        provide: DRIZZLE,

        inject: [ConfigService],

        useFactory: (configService: ConfigService) => {
            const databaseUrl = configService.getOrThrow<string>('DATABASE_URL');
            const sql = neon(databaseUrl);
            return drizzle({ client: sql, });
        },}],
    exports: [DRIZZLE]
})
export class DatabaseModule { }