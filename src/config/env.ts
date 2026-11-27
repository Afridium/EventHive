import dotenv from 'dotenv';
import path from 'path';

dotenv.config({
    path: path.join(process.cwd(), '.env')
})

const config = {
    port: process.env.PORT,
    DB_POOL_URL: process.env.DB_URL_POOL
}

export default config;