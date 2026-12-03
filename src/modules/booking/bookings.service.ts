import { pool } from "../../config/db";
import type { IBookings } from "./bookings.interface";

const addBookingToDB = async (payload: IBookings, id: number) => {
    const { event_id, tickets_booked } = payload;
    if (typeof event_id !== "number" || !Number.isInteger(event_id)) {
        throw new Error("Invalid_Event_Id");
    }
    if (typeof tickets_booked !== "number" || !Number.isInteger(tickets_booked) || tickets_booked <= 0) {
        throw new Error("Invalid_Tickets_Booked");
    }
    const checkOrganizer = await pool.query(
        `
        SELECT organizer_id, date, total_seats, available_seats, price from events WHERE id = $1
        `
        , [event_id]);
    if (checkOrganizer.rowCount === 0) {
        throw new Error("Event_Not_Found");
    }
    const eventInfo = checkOrganizer.rows[0]
    if (eventInfo.organizer_id === id) {
        throw new Error("Organizer_Booking_Own_Event");
    }
    if (new Date(eventInfo.date) < new Date()) {
        throw new Error("Event_Passed");
    }
    if (eventInfo.available_seats < tickets_booked) {
        throw new Error("Insufficient_Seats");
    }
    const total_price = Number(eventInfo.price) * Number(tickets_booked);
    console.log(total_price);
    await pool.query(
        `
        UPDATE events 
        SET available_seats = available_seats - $1, updated_at = NOW()
        WHERE id = $2
        `
        , [tickets_booked, event_id])
    const result = await pool.query(
        `
        INSERT INTO bookings (event_id, attendee_id, tickets_booked, total_price, status)
        VALUES ($1, $2, $3, $4, 'confirmed') RETURNING *
        `
        , [event_id, id, tickets_booked, total_price])

    return result;
}

const getBookingFromDB = async (id: string) => {
    const result = await pool.query(
        `
        SELECT events.id AS events_id, events.title AS event_title, events.date AS event_date, events.location AS event_location, bookings.id AS booking_id, bookings.tickets_booked, bookings.total_price, bookings.status, bookings.created_at
        FROM events
        INNER JOIN bookings ON events.id = bookings.event_id
        WHERE attendee_id = $1
        `
        , [id]);
    return result
}

const cancelEventInDB = async (booking_id: Number, auth_id: Number) => {

    const checkBooking = await pool.query(
        `
        SELECT bookings.*, events.date AS event_date
        FROM bookings
        INNER JOIN events ON events.id = bookings.event_id
        WHERE bookings.id = $1
        `
        , [booking_id])

    if (checkBooking.rowCount === 0) {
        throw new Error("Booking_Not_Found");
    }
    const booking = checkBooking.rows[0];
    if (booking.attendee_id !== auth_id) {
        throw new Error("Not_Booking_Owner");
    }
    if (booking.status === "cancelled") {
        throw new Error("Already Cancelled");
    }
    if (new Date(booking.event_date) < new Date()) {
        throw new Error("Event_Passed");
    }
    const result = await pool.query(
        `
        UPDATE bookings
        SET status = 'cancelled', updated_at = NOW()
        WHERE id = $1
        RETURNING *
        `
        , [booking_id])

    await pool.query(`
        UPDATE events
        SET available_seats = available_seats + $1, updated_at = NOW()
        WHERE id = $2
        `, [booking.tickets_booked, booking.event_id])

    return result;
}
export const bookingsService = {
    addBookingToDB,
    getBookingFromDB,
    cancelEventInDB
}