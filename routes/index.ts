import { Request, Response, Router } from "express";
import authRouter from "./auth/auth.router";
import { ResponseMessage } from "../types/ResponseMessage";
import { StatusCode } from "../types/StatusCode";
import userRouter from "./user/user.router";
import TokenService from "../services/token/token.service";
import signToken from "../middleware/jwt/signToken";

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
    } as ResponseMessage<{ text: string}>);
});

appRouter.post("/token", async (req: Request, res: Response) => {
    const refreshToken: string | undefined = req.body.REFRESH_TOKEN;
    const userId: string | undefined = req.body.userId;

    if (refreshToken && userId) {
        try {
            const isTokenExists: boolean = await TokenService.isRefreshTokenExists(refreshToken);

            if (isTokenExists) {
                const accessToken = signToken(userId);

                const status: StatusCode = 200;
                res.status(status).send({
                    status: status,
                    data: {
                        accessToken: accessToken
                    }
                })
            }
        } catch (e: unknown) {
            const status: StatusCode = 500
            res.sendStatus(status);
        }
    }else {
        const status: StatusCode = 400;
        res.sendStatus(status);
    }
});

export default appRouter;