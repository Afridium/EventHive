import { Router } from "express";
import { eventsController } from "./events.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.post("/", authMiddleware('organizer'),eventsController.postEvent);
router.get("/", eventsController.getAllEvent);
router.get("/:id", eventsController.getEventByID);
router.patch("/:id",authMiddleware('organizer'), eventsController.updateEvent);
router.delete("/:id", authMiddleware('organizer'), eventsController.deleteEvent);

export const eventRoute = router