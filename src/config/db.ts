import { Pool } from "pg";
import config from "./env";

export const pool = new Pool({
    connectionString: config.DB_POOL_URL
})

export const initDB = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(64) NOT NULL,
            email VARCHAR(64) UNIQUE NOT NULL,
            password VARCHAR(64) NOT NULL,
            role VARCHAR(16) NOT NULL DEFAULT 'attendee',
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW(),
            )
            `)
    } catch (error) {
        console.log(error);
    }

}