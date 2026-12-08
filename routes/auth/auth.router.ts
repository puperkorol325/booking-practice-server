import { Router } from "express";
import AuthController from "../../controllers/auth/auth.controller";

const authRouter: Router = Router();

authRouter.post("/reg", AuthController.registration);

authRouter.post("/login", AuthController.login);

export default authRouter;