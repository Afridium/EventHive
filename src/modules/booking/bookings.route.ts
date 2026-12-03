import { Router } from "express";
import { bookingsController } from "./bookings.controller";

const router = Router();

router.post('/', bookingsController.bookEvent);
router.get('/', bookingsController.getEvent);
router.patch('/:id/cancel', bookingsController.cancelEvent)

export const bookingsRoute = router;