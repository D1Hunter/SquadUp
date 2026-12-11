import {
    IsEmail,
    IsOptional,
    IsString,
    IsUrl,
    Length,
} from 'class-validator';

export class CreateUserDto {
    @IsString({ message: 'Username must be a string.' })
    @Length(5, 30, {
        message: 'Username must contain from 5 to 30 characters.',
    })
    readonly username!: string;

    @IsString({ message: 'Email must be a string.' })
    @IsEmail({}, {
        message: 'Invalid email address.',
    })
    readonly email!: string;

    @IsString({ message: 'Password must be a string.' })
    @Length(8, 255, {
        message: 'Password must contain at least 8 characters.',
    })
    readonly password!: string;
}