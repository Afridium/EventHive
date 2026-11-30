import { Router } from "express";
import { eventsController } from "./events.controller";
import { authMiddleware } from "../../middleware/auth.middleware";

const router = Router();

router.post("/", authMiddleware('organizer'),eventsController.postEvent);
router.get("/", eventsController.getAllEvent)


export const eventRoute = router