import { Router } from "express";
import { HotelController } from "../../controllers/hotel/hotel.controller";

const hotelRouter: Router = Router();

hotelRouter.get("/", HotelController.list);
hotelRouter.get("/:id/rooms", HotelController.rooms);
hotelRouter.get("/:id/reviews", HotelController.reviews);
hotelRouter.get("/:id", HotelController.getHotel);

export default hotelRouter;
