import { Pool } from "pg";
import config from "./env";

export const pool = new Pool({
    connectionString: config.DATABASE_URL
})

export const initDB = async () => {
    try {
        await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(64) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password TEXT NOT NULL,
            role VARCHAR(16) NOT NULL DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        )
            `)

        await pool.query(`
                CREATE TABLE IF NOT EXISTS events(
                id SERIAL PRIMARY KEY,
                title VARCHAR(64) NOT NULL,
                description TEXT NOT NULL,
                category VARCHAR(32) NOT NULL,
                date TIMESTAMP NOT NULL,
                location TEXT NOT NULL,
                total_seats INT NOT NULL CHECK (total_seats > 0),
                available_seats INT NOT NULL CHECK (available_seats >= 0),
                price NUMERIC(10,2) NOT NULL CHECK (price >= 0),
                organizer_id INT NOT NULL REFERENCES users(id),
                created_at TIMESTAMP DEFAULT NOW(),
                updated_at TIMESTAMP DEFAULT NOW(),
                CHECK (available_seats <= total_seats)
                )
                `)

        await pool.query(`
                    CREATE TABLE IF NOT EXISTS bookings(
                    id SERIAL PRIMARY KEY,
                    event_id INT NOT NULL REFERENCES events(id) ON DELETE CASCADE,
                    attendee_id INT NOT NULL REFERENCES users(id),
                    tickets_booked INT NOT NULL CHECK (tickets_booked > 0),
                    total_price NUMERIC(10,2) NOT NULL CHECK (total_price >= 0),
                    status VARCHAR(16) NOT NULL DEFAULT 'confirmed' CHECK (status IN('confirmed', 'cancelled')),
                    created_at TIMESTAMP DEFAULT NOW(),
                    updated_at TIMESTAMP DEFAULT NOW()
                    )
                    `)
    } catch (error) {
        console.log(error);
        process.exit(1); // or: throw error;
    }

}