import { NextFunction, Request, Response } from "express";
import { HotelTypeService } from "../../services/hotelType/hotelType.service";
import { StatusCode } from "../../types/StatusCode";

export class HotelTypeController {

    static async list(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            const status: StatusCode = 200;
            response.status(status).send({
                status: status,
                data: await HotelTypeService.GetHotelTypes()
            });
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }
}
