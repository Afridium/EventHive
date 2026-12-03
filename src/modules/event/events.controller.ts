import type { Request, Response } from "express";
import { eventsService } from "./events.service";
import { handleError } from "../../utils/errorHandler";

const postEvent = async (req: Request, res: Response) => {
    try {
        const organizer_id = req.user?.id;
        if (!organizer_id) {
            return res.status(401).json({ success: false, message: "Unauthorized" })
        }
        const result = await eventsService.postEventInDB(req.body, organizer_id);
        res.status(201).json({
            "success": "true",
            "message": "Event created successfully",
            "data": result.rows[0]
        })
    } catch (error: any) {
        if (error.message === 'Invalid_Title') {
            return handleError(res, 400, "Validation Error", "title", "Title Required")
        }
        if (error.message === 'Invalid_Description') {
            return handleError(res, 400, "Validation Error", "description", "Description Required")
        }
        if (error.message === 'Invalid_Category') {
            return handleError(res, 400, "Validation Error", "category", "Category Required")
        }
        if (error.message === 'Invalid_Location') {
            return handleError(res, 400, "Validation Error", "location", "Location Required")
        }
        if (error.message === 'Invalid_Date') {
            return handleError(res, 400, "Validation Error", "date", "Must be a valid date")
        }
        if (error.message === 'Invalid_Total_Seats') {
            return handleError(res, 400, "Validation Error", "total_seats", "Must be an integer and greater than 0")
        }
        if (error.message === 'Invalid_Price') {
            return handleError(res, 400, "Validation Error", "price", "Must be a number, 0 or more")
        }

        return handleError(res, 500, "Internal Server Error")
    }
}

const getAllEvent = async (req: Request, res: Response) => {
    try {
        const searchParam = req.query?.search;
        const result = typeof searchParam === "string" && searchParam.trim() ? await eventsService.getEventsFromDB(searchParam) : await eventsService.getEventsFromDB();
        return res.status(200).json(
            {
                "success": true,
                "message": "Events retrieved successfully",
                "data": result.rows
            }
        )
    } catch (error) {
        return handleError(res, 500, "Internal Server Error")
    }
}

const getEventByID = async (req: Request, res: Response) => {

    try {
        const id = Number(req.params.id);
        if (!Number.isInteger(id) || id <= 0 || id > 2147483647) {
            return handleError(res, 400, "Validation Error", "id", "Must be a positive integer");
        }
        const result = await eventsService.getEventsFromDBbyID(id);
        if (result.rowCount === 0) {
            return handleError(res, 404, "Event Not Found", "id", "No Event with this id");
        }
        const { organizer_user_id, organizer_name, organizer_email, created_at, updated_at, ...eventData } = result.rows[0];
        res.status(200).json({
            "success": true,
            "message": "Event retrieved successfully",
            "data": {
                ...eventData,
                "organizer": {
                    "id": organizer_user_id,
                    "name": organizer_name,
                    "email": organizer_email
                },
                "created_at": created_at,
                "updated_at": updated_at
            }
        })
    } catch (error) {
        return handleError(res, 500, "Internal Server Error");
    }
}

const updateEvent = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        if (!req.user) {
            return res.status(401).json({
                "success": false,
                "message": "Unauthorized"
            })
        }
        const result = await eventsService.updateEventInDB(req.body, id as string, req.user.id);
        res.status(200).json(
            {
                "success": true,
                "message": "Event updated successfully",
                "data": result.rows[0]
            }
        )
    } catch (error: any) {
        switch (error.message) {
            case "Event_Not_Found":
                return handleError(res, 400, "Validation Error", "id", "No Event With This Id")
            case "Forbidden":
                return handleError(res, 403, "Forbidden", "id", "You are not the owner of this event")
            case "Empty_Body":
                return handleError(res, 400, "Validation Error", "id", "Atleast one field is required");
            case "Invalid_Title":
                return handleError(res, 400, "Validation Error", "title", "Title must be non empty")
            case "Invalid_Description":
                return handleError(res, 400, "Validation Error", "description", "Description must be non empty")
            case "Invalid_Category":
                return handleError(res, 400, "Validation Error", "category", "Category must be non empty")
            case "Invalid_Location":
                return handleError(res, 400, "Validation Error", "location", "Location must be non empty")
            case "Invalid_Total_Seats":
                return handleError(res, 400, "Validation Error", "total_seats", "Must be an integer greater than 0")
            case "Invalid_Price":
                return handleError(res, 400, "Validation Error", "price", "Must be a number, 0 or more")
            case "Invalid_Seats":
                return handleError(res, 400, "Validation Error", "total_seats", "Cannot be lower than tickets already sold")
            default:
                return handleError(res, 500, "Internal Server Error");
        }
    }


}

const deleteEvent = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        if (!req.user) {
            return handleError(res, 401, "Unauthorized");
        }
        const result = await eventsService.deleteEventinDB(id as string, req.user.id);
        res.status(200).json(
            {
                "success": true,
                "message": "Event deleted successfully",
                "data": null
            }
        )
    } catch (error: any) {
        switch (error.message) {
            case "Event_Not_Found":
                return handleError(res, 404, "Event not found", "id", "No Event with this id");
            case "Invalid_Id":
                return handleError(res, 400, "Validation Error", "id", "Must be a positive integer");
            case "Forbidden":
                return handleError(res, 403, "Forbidden", "id", "You are not the owner of this event");
            case "Has_Confirmed_Bookings":
                return handleError(res, 400, "Event has confirmed bookings", "id", "Cannot delete and event with confirmed bookings");
            default:
                return handleError(res, 500, "Internal Server Error");

        }
    }

}

export const eventsController = {
    postEvent,
    getAllEvent,
    getEventByID,
    updateEvent,
    deleteEvent
}