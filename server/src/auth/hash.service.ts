import { Injectable } from "@nestjs/common";
import { randomBytes, scrypt, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";

const scryptAsync = promisify(scrypt);

@Injectable()
export class HashService {
    constructor() { }
     async hash(value: string): Promise<string> {
            const salt = randomBytes(16).toString('hex');
    
            const derivedKey = (await scryptAsync(
                value,
                salt,
                64,
            )) as Buffer;
    
            return `${salt}:${derivedKey.toString('hex')}`;
        }
    
        async compare(
            value: string,
            hashValue: string,
        ): Promise<boolean> {
            const [salt, hash] = hashValue.split(':');
    
            const derivedKey = (await scryptAsync(
                value,
                salt,
                64,
            )) as Buffer;
    
            return timingSafeEqual(
                Buffer.from(hash, 'hex'),
                derivedKey,
            );
        }
}