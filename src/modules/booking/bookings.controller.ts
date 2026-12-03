import type { Request, Response } from "express";
import { bookingsService } from "./bookings.service";
import { handleError } from "../../utils/errorHandler";

const bookEvent = async (req: Request, res: Response) => {
    try {
        const id = req.user?.id;
        const result = await bookingsService.addBookingToDB(req.body, id);
        console.log("all good");
        res.status(201).json({
            "success": true,
            "message": "Tickets booked successfully",
            "data": result.rows[0]
        })
    } catch (error: any) {
        if (error.message === "Invalid_Event_Id") {
            return handleError(
                res,
                400,
                "Validation Error",
                "event_id",
                "Must be an integer"
            )
        }
        if (error.message === "Invalid_Tickets_Booked") {
            return handleError(
                res,
                400,
                "Validation Error",
                "tickets_booked",
                "Must be at least 1"
            )
        }
        if (error.message === "Event_Not_Found") {
            return handleError(
                res,
                404,
                "Event not found",
                "event_id",
                "No event with this id"
            )
        }
        if (error.message === "Organizer_Booking_Own_Event") {
            return handleError(
                res,
                403,
                "Forbidden",
                "event_id",
                "Organizers Cannot Book Their Own Event"
            )
        }
        if (error.message === "Event_Passed") {
            return handleError(
                res,
                400,
                "Event already passed",
                "event_id",
                "This event has already taken place"
            )
        }
        if (error.message === "Insufficient_Seats") {
            return handleError(
                res,
                400,
                "Insufficient seats",
                "tickets_booked",
                "Not enough seats"
            )
        }
        handleError(res, 500, "Booking Failed")

    }
}

const getEvent = async (req: Request, res: Response) => {
    try {
        const id = req.user?.id;
        if (!id) {
            return handleError(res, 401, "Invalid Token")
        }
        const result = await bookingsService.getBookingFromDB(id);
        const data = result.rows.map((row) => {
            return {
                "id": row.booking_id,
                "event": {
                    "id": row.events_id,
                    "title": row.event_title,
                    "date": row.event_date,
                    "location": row.event_location
                },
                "tickets_booked": row.tickets_booked,
                "total_price": row.total_price,
                "status": row.status,
                "created_at": row.created_at
            }
        })
        res.status(200).json({
            "success": true,
            "message": "Bookings retrieved successfully",
            data
        })
    } catch (error) {
        return handleError(res, 500, "failed to retrieve bookings")
    }
}

const cancelEvent = async (req: Request, res: Response) => {
    try {
        const auth_id = Number(req.user?.id);
        if (!auth_id) {
            return handleError(res, 401, "Unauthorized")
        }
        const bookingID = Number(req.params.id);
        
        const result = await bookingsService.cancelEventInDB(bookingID, auth_id);
        res.status(200).json(
            {
                "success": true,
                "message": "Booking cancelled successfully",
                "data": result.rows[0]
            }
        )

    } catch (error: any) {
        if(error.message === "Invalid_Booking_Id"){
            return handleError(res, 400, "Validation Error", "id", "Must be a positive integer");
        }
        if(error.message === "Booking_Not_Found"){
            return handleError(res, 404, "Booking not found", "id", "No booking with this id is found")
        }
        if(error.message === "Already_Cancelled"){
            return handleError(res, 409, "Conflict", "id", "Booking is already cancelled")
        }
        if(error.message === "Event_Passed"){
            return handleError(res, 400, "Event already passed", "id", "Cannot cancel since the event is already passed");
        }
        handleError(res, 500, "Cancel failed");
    }
}
export const bookingsController = {
    bookEvent,
    getEvent,
    cancelEvent
}