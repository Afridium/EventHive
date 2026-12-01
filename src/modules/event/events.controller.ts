import type { Request, Response } from "express";
import { eventsService } from "./events.service";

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
       if(error.message === 'Validation'){
        return res.status(400).json({
            "success": false,
            "message": "Invalid or missing fields"
        })
       }
       return res.status(500).json({
        "success": false,
        "message": "Internal Server Error"
       })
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
        return res.status(500).json({
            "success": false,
            "message": "Internal Server Error"
        })
    }
}

const getEventByID = async (req: Request, res: Response) => {

    try {
        const { id } = req.params;
        if (!/^\d+$/.test(id as string)) {
            return res.status(400).json({
                "success": false,
                "message": "Invalid event ID"
            })
        }
        const result = await eventsService.getEventsFromDBbyID(id as string);
        if (result.rowCount === 0) {
            return res.status(404).json({
                "success": false,
                "message": "Event Not Found",
            })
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
        return res.status(404).json({
            "success": false,
            "message": "Event not found",
            "error": error
        })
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
                return res.status(404).json({
                    "success": false,
                    "message": "Event not found"
                })
            case "Forbidden":
                return res.status(403).json({
                    "success": false,
                    "message": "Not the owner"
                })
            case "Empty_Body":
            case "Validation":
                return res.status(400).json({
                    "success": false,
                    "message": "Invalid or missing fields"
                })
            case "Invalid_Seats":
                return res.status(400).json({
                    "success": false,
                    "message": "total_seats cannot be lower than tickets already sold"
                })
            default:
                return res.status(500).json({
                    "success": false,
                    "message": "Internal Server Error"
                })
        }
    }


}

const deleteEvent = async (req: Request, res: Response) => {
    try {
        const { id } = req.params;
        if (!req.user) {
            return res.status(401).json({
                "success": false,
                "message": "Unauthorized"
            })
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
                return res.status(404).json({
                    "success": false,
                    "message": "Event Not Found"
                });
            case "Forbidden":
                return res.status(403).json({
                    "success": false,
                    "message": "Not the owner"
                });
            case "Has_Confirmed_Bookings":
                return res.status(400).json({
                    "success": false,
                    "message": "Event has confirmed bookings and cannot be deleted"
                })
            default:
                return res.status(500).json({
                    "success": false,
                    "message": "Internal Server Error"
                })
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