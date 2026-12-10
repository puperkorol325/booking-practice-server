import { NextFunction, Request, Response } from "express";
import { HotelService } from "../../services/hotel/hotel.service";
import { StatusCode } from "../../types/StatusCode";
import { ResponseError } from "../../types/ResponseError";

function queryString(value: unknown): string | undefined {
    return typeof value === "string" && value.length > 0 ? value : undefined;
}

function queryNumber(value: unknown): number | undefined {
    if (typeof value !== "string" || value.length === 0) {
        return undefined;
    }
    const number = Number(value);
    return Number.isFinite(number) ? number : undefined;
}

function sendData(response: Response, data: unknown): void {
    if (data && typeof data === "object" && "text" in data && "name" in data) {
        const error = data as ResponseError;
        const status: StatusCode = error.name === "NOT_FOUND" ? 404 : 500;
        response.status(status).send({
            status: status,
            data: {},
            error: error
        });
        return;
    }

    const status: StatusCode = 200;
    response.status(status).send({
        status: status,
        data: data
    });
}

export class HotelController {

    static async list(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            const hotels = await HotelService.Search({
                city: queryString(request.query.city),
                country: queryString(request.query.country),
                type: queryString(request.query.type),
                feature: queryString(request.query.feature),
                minRating: queryNumber(request.query.minRating),
                maxRating: queryNumber(request.query.maxRating),
                guests: queryNumber(request.query.guests),
                minPrice: queryNumber(request.query.minPrice),
                maxPrice: queryNumber(request.query.maxPrice)
            });
            sendData(response, hotels);
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

    static async getHotel(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            sendData(response, await HotelService.GetHotel(request.params.id as string));
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

    static async rooms(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            sendData(response, await HotelService.GetRooms(request.params.id as string));
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

    static async reviews(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            sendData(response, await HotelService.GetReviews(request.params.id as string));
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }
}
