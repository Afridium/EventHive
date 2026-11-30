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
    } catch (error) {
        res.status(400).json({
            "success": false,
            "message": "Event posting failed",
            "error": error
        })
    }
}

const getAllEvent = async (req: Request, res: Response) => {
    try {
        const searchParam = req.query?.search;
        const result = typeof searchParam === "string" && searchParam.trim() ? await eventsService.getEventsFromDB(searchParam) : await eventsService.getEventsFromDB();
        res.status(200).json(
            {
                "success": true,
                "message": "Events retrieved successfully",
                "data": result.rows
            }
        )
    } catch (error) {
        res.status(400).json({
            "success": false,
            "message": "Data not found",
            "error": error
        })
    }
}

export const eventsController = {
    postEvent,
    getAllEvent
}