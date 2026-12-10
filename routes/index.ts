import { Request, Response, Router } from "express";
import jwt from "jsonwebtoken";
import { ClientResponseError } from "pocketbase";
import authRouter from "./auth/auth.router";
import { ResponseMessage } from "../types/ResponseMessage";
import { StatusCode } from "../types/StatusCode";
import userRouter from "./user/user.router";
import TokenService from "../services/token/token.service";
import signToken from "../middleware/jwt/signToken";
import countryRouter from "./catalog/country.router";
import cityRouter from "./catalog/city.router";
import hotelTypeRouter from "./hotelType/hotelType.router";
import featureRouter from "./feature/feature.router";
import hotelRouter from "./hotel/hotel.router";
import bookingRouter from "./booking/booking.router";
import reviewRouter from "./review/review.router";

const appRouter: Router = Router();

appRouter.use("/auth", authRouter);

appRouter.use("/users", userRouter);
appRouter.use("/countries", countryRouter);
appRouter.use("/cities", cityRouter);
appRouter.use("/hotel-types", hotelTypeRouter);
appRouter.use("/features", featureRouter);
appRouter.use("/hotels", hotelRouter);
appRouter.use("/bookings", bookingRouter);
appRouter.use("/reviews", reviewRouter);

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

    if (!refreshToken) {
        res.sendStatus(400);
        return;
    }

    try {
        const payload = jwt.verify(
            refreshToken,
            process.env.REFRESH_TOKEN_SECRET as string
        ) as { id?: string };

        if (!payload.id) {
            res.sendStatus(403);
            return;
        }

        const isTokenExists: boolean = await TokenService.isRefreshTokenExists(refreshToken);

        if (!isTokenExists) {
            res.sendStatus(403);
            return;
        }

        const status: StatusCode = 200;
        res.status(status).send({
            status: status,
            data: {
                accessToken: signToken(payload.id)
            }
        });
    } catch (e: unknown) {
        if (e instanceof ClientResponseError && e.status === 404) {
            res.sendStatus(403);
            return;
        }
        if (e instanceof jwt.JsonWebTokenError) {
            res.sendStatus(403);
            return;
        }
        res.sendStatus(500);
    }
});

export default appRouter;