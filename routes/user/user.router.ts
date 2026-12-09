import { Router } from "express";
import { UserController } from "../../controllers/user/user.controller";

const userRouter: Router = Router();

userRouter.get("/:id", UserController.getUser);

export default userRouter;