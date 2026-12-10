import { NextFunction, Request, Response } from "express";
import { ReviewService } from "../../services/review/review.service";
import { ResponseError } from "../../types/ResponseError";
import { StatusCode } from "../../types/StatusCode";

function currentUserId(request: Request): string | undefined {
    return (request as Request & { userID?: string }).userID;
}

export class ReviewController {

    static async create(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        const userId = currentUserId(request);
        if (!userId) {
            response.sendStatus(403);
            return;
        }

        try {
            const data = await ReviewService.Create(
                userId,
                request.body.hotel,
                request.body.text,
                Number(request.body.rating)
            );

            if (data && typeof data === "object" && "name" in data && "text" in data && !("id" in data)) {
                const error = data as ResponseError;
                const status: StatusCode = error.name === "NOT_FOUND"
                    ? 404
                    : error.name === "BAD_REQUEST"
                        ? 400
                        : 500;

                response.status(status).send({
                    status: status,
                    data: {},
                    error: error
                });
                return;
            }

            const status: StatusCode = 201;
            response.status(status).send({
                status: status,
                data: data
            });
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }
}
