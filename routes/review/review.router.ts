import { Router } from "express";
import authenticateToken from "../../middleware/jwt/authenticateToken";
import { ReviewController } from "../../controllers/review/review.controller";

const reviewRouter: Router = Router();

reviewRouter.post("/", authenticateToken, ReviewController.create);

export default reviewRouter;
