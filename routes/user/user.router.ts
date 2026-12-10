import { Router } from "express";
import { UserController } from "../../controllers/user/user.controller";
import authenticateToken from "../../middleware/jwt/authenticateToken";

const userRouter: Router = Router();

userRouter.get("/:id", authenticateToken, UserController.getUser);
userRouter.patch("/:id", authenticateToken, UserController.updateUser);

export default userRouter;