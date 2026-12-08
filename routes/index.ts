import { Request, Response, Router } from "express";
import authRouter from "./auth/auth.router";

const appRouter: Router = Router();

appRouter.use("/auth", authRouter);

appRouter.get("/", (req: Request, res: Response) => {
    res.status(200).send({ text: "Entry point" });
});

export default appRouter;