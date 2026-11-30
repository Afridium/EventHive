import events from "events";
import { pool } from "../../config/db";
import type { IEvents } from "./events.interface";

const postEventInDB = async (payload: IEvents, id: number) => {
    const { title, description, category, date, location, total_seats, price } = payload;
    if (!Number.isInteger(total_seats) || total_seats <= 0) {
        throw new Error("Total seats must be integer or more than 0");
    }
    const available_seats = total_seats;
    const result = await pool.query(`
        INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id)
        VALUES($1, $2, $3, $4, $5, $6, $7, $8, $9) RETURNING *
        `, [title, description, category, date, location, total_seats, available_seats, price, id]);
    return result;
}

const getEventsFromDB = async (searchParam?: string) => {
    let result;
    if (searchParam) {
        result = await pool.query(`
        SELECT * 
        FROM events
        WHERE title ILIKE $1
        OR description ILIKE $1
        `, [`%${searchParam}%`])
    } else {
        result = await pool.query(`
            SELECT *
            FROM events
            `)
    }

    return result;
}

export const eventsService = {
    postEventInDB,
    getEventsFromDB
}