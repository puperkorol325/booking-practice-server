import { Router } from "express";
import { HotelTypeController } from "../../controllers/hotelType/hotelType.controller";

const hotelTypeRouter: Router = Router();

hotelTypeRouter.get("/", HotelTypeController.list);

export default hotelTypeRouter;
