import dotenv from 'dotenv';
import type { SignOptions } from 'jsonwebtoken';
import path from 'path';

dotenv.config({
    path: path.join(process.cwd(), '.env')
})

const config = {
    PORT: process.env.PORT,
    DATABASE_URL: process.env.DATABASE_URL as string,
    JWT_SECRET: process.env.JWT_SECRET as string,
    JWT_EXPIRES_IN: (process.env.JWT_EXPIRES_IN || "7d") as NonNullable<SignOptions['expiresIn']>

}

export default config;