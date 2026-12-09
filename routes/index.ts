import { Request, Response, Router } from "express";
import authRouter from "./auth/auth.router";
import { ResponseMessage } from "../types/ResponseMessage";
import { StatusCode } from "../types/StatusCode";
import userRouter from "./user/user.router";

const appRouter: Router = Router();

appRouter.use("/auth", authRouter);

appRouter.use("/users", userRouter);

appRouter.get("/", (req: Request, res: Response) => {
    const status: StatusCode = 200;

    res.status(status).send({
        status: status,
        data: {
            text: "EntryPoint"
        }
    } as ResponseMessage);
});

export default appRouter;