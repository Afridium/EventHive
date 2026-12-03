import events from "events";
import { pool } from "../../config/db";
import type { IEvents } from "./events.interface";

const postEventInDB = async (payload: IEvents, id: number) => {
    const { title, description, category, date, location, total_seats, price } = payload;

    if (typeof title !== "string" || title.trim() === "") {
        throw new Error("Invalid_Title");
    }
    if (typeof description !== "string" || description.trim() === "") {
        throw new Error("Invalid_Description");
    }
    if (typeof category !== "string" || category.trim() === "") {
        throw new Error("Invalid_Category");
    }
    if (typeof location !== "string" || location.trim() == "") {
        throw new Error("Invalid_Location");
    }
    if (typeof date !== "string" || Number.isNaN(Date.parse(date))) {
        throw new Error("Invalid_Date");
    }
    if (!Number.isInteger(total_seats) || total_seats <= 0) {
        throw new Error("Invalid_Total_Seats");
    }
    if (typeof price !== "number" || Number.isNaN(price) || price < 0) {
        throw new Error("Invalid_Price");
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
        ORDER BY created_at DESC
        `, [`%${searchParam}%`])
    } else {
        result = await pool.query(`
            SELECT *
            FROM events
            ORDER BY created_at DESC
        `)
    }
    return result;
}

const getEventsFromDBbyID = async (payload: number) => {
    const id = payload;
    const result = await pool.query(`
        SELECT events.*, users.id as organizer_user_id, users.name as organizer_name, users.email as organizer_email
        FROM events
        INNER JOIN users ON events.organizer_id = users.id
        WHERE events.id = $1
        `, [id])
    return result;
}

const updateEventInDB = async (payload: Partial<IEvents>, id: string, userID: string) => {
    const { title, description, category, date, location, total_seats, price } = payload;

    const eventCheck = await pool.query(
        `SELECT id, organizer_id FROM events WHERE id = $1`
        , [id])

    if (eventCheck.rowCount === 0) {
        throw new Error("Event_Not_Found");
    }

    if (String(eventCheck.rows[0].organizer_id) !== String(userID)) {
        throw new Error("Forbidden");
    }

    const fields = [title, description, category, date, location, total_seats, price];

    if (fields.every(f => f === undefined)) {
        throw new Error("Empty_Body");
    }

    if (title !== undefined && (typeof title !== "string" || title.trim() == "")) {
        throw new Error("Invalid_Title");
    }
    if (description !== undefined && (typeof description !== "string" || description.trim() === "")) {
        throw new Error("Invalid_Description");
    }
    if (category !== undefined && (typeof category !== "string" || category.trim() === "" || category.length > 32)) {
        throw new Error("Invalid_Category");
    }
    if (location !== undefined && (typeof location !== "string" || location.trim() === "")) {
        throw new Error("Invalid_Location");
    }
    if (date !== undefined && (typeof date !== "string" || Number.isNaN(Date.parse(date)))) {
        throw new Error("Invalid_Date");
    }
    if (total_seats !== undefined && (!Number.isInteger(total_seats) || total_seats <= 0)) {
        throw new Error("Invalid_Total_Seats");
    }
    if (price !== undefined && (typeof price !== "number" || price < 0)) {
        throw new Error("Invalid_Price");
    }

    let available_seats: number | undefined;
    if (total_seats !== undefined && total_seats !== null) {
        const soldTickets = await pool.query(`
        SELECT COALESCE(SUM(tickets_booked), 0) as sold
        FROM bookings
        WHERE event_id = $1 AND status = $2
        `, [id, 'confirmed']);
        const sold = Number(soldTickets.rows[0].sold);
        const new_total_seats = total_seats;
        available_seats = new_total_seats - sold;
        if (available_seats < 0) {
            throw new Error("Invalid_Seats");
        }
    }

    const result = await pool.query(`
            UPDATE events
            SET title=COALESCE($1, title), description=COALESCE($2, description), category=COALESCE($3, category), date=COALESCE($4, date), location=COALESCE($5, location), total_seats=COALESCE($6, total_seats), available_seats=COALESCE($7, available_seats), price=COALESCE($8, price), updated_at=NOW() 
            WHERE id = $9
            RETURNING *
        `, [title ?? null, description ?? null, category ?? null, date ?? null, location ?? null, total_seats ?? null, available_seats ?? null, price ?? null, id])
    return result;
}

const deleteEventinDB = async (payload: string, userID: string) => {
    const id = payload;
    if(!/^\d+$/.test(id)){
        throw new Error ("Invalid_Id");
    }
    const eventResult = await pool.query(
        `SELECT id, organizer_id FROM events WHERE id = $1`
        , [id])
    if (eventResult.rowCount === 0) {
        throw new Error("Event_Not_Found");;
    }
    if (String(eventResult.rows[0].organizer_id) !== String(userID)) {
        throw new Error("Forbidden");
    }
    const checkBookingStatus = await pool.query(
        `
        SELECT 1
        FROM bookings
        WHERE event_id = $1 AND status = 'confirmed' LIMIT 1
        `
        , [id]);
    if (checkBookingStatus.rows.length > 0) {
        throw new Error("Has_Confirmed_Bookings");
    }
    const result = await pool.query(
        `
        DELETE FROM events WHERE id = $1
        `
        , [id]);
}
export const eventsService = {
    postEventInDB,
    getEventsFromDB,
    getEventsFromDBbyID,
    updateEventInDB,
    deleteEventinDB
}