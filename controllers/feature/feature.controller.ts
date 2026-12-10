import { NextFunction, Request, Response } from "express";
import { FeatureService } from "../../services/feature/feature.service";
import { StatusCode } from "../../types/StatusCode";

export class FeatureController {

    static async list(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            const status: StatusCode = 200;
            response.status(status).send({
                status: status,
                data: await FeatureService.GetFeatures()
            });
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }
}
