import { NextFunction, Request, Response } from "express";
import { BookingService } from "../../services/booking/booking.service";
import { ResponseError } from "../../types/ResponseError";
import { StatusCode } from "../../types/StatusCode";

function currentUserId(request: Request): string | undefined {
    return (request as Request & { userID?: string }).userID;
}

function sendData(response: Response, data: unknown, success: StatusCode = 200): void {
    if (data && typeof data === "object" && "text" in data && "name" in data) {
        const error = data as ResponseError;
        const status: StatusCode = error.name === "NOT_FOUND"
            ? 404
            : error.name === "FORBIDDEN"
                ? 403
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

    response.status(success).send({
        status: success,
        data: data
    });
}

export class BookingController {

    static async quote(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            sendData(response, await BookingService.Quote(request.body));
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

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
            sendData(response, await BookingService.Create(userId, request.body), 201);
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

    static async list(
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
            sendData(response, await BookingService.List(userId));
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

    static async getOne(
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
            sendData(response, await BookingService.GetOne(userId, request.params.id as string));
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

    static async cancel(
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
            sendData(response, await BookingService.Cancel(userId, request.params.id as string));
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }
}
