import { NextFunction, Request, Response } from "express";
import { CatalogService } from "../../services/catalog/catalog.service";
import { StatusCode } from "../../types/StatusCode";

function sendList(response: Response, data: unknown): void {
    const status: StatusCode = 200;
    response.status(status).send({
        status: status,
        data: data
    });
}

export class CatalogController {

    static async countries(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            sendList(response, await CatalogService.GetCountries());
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

    static async cities(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            const country = typeof request.query.country === "string" ? request.query.country : undefined;
            sendList(response, await CatalogService.GetCities(country));
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

}
