import { Router } from "express";
import authenticateToken from "../../middleware/jwt/authenticateToken";
import { BookingController } from "../../controllers/booking/booking.controller";

const bookingRouter: Router = Router();

bookingRouter.use(authenticateToken);
bookingRouter.post("/quote", BookingController.quote);
bookingRouter.post("/", BookingController.create);
bookingRouter.get("/", BookingController.list);
bookingRouter.get("/:id", BookingController.getOne);
bookingRouter.patch("/:id", BookingController.cancel);

export default bookingRouter;
