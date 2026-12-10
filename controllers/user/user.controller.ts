import { NextFunction, Request, Response } from "express";
import { UserDTO } from "../../services/user/userDTO";
import { UserService } from "../../services/user/user.service";
import { ResponseError } from "../../types/ResponseError";
import { StatusCode } from "../../types/StatusCode";

function currentUserId(request: Request): string | undefined {
    return (request as Request & { userID?: string }).userID;
}

function sendResult(response: Response, data: UserDTO | ResponseError): void {
    if ("text" in data) {
        const status: StatusCode = data.name === "NOT_FOUND"
            ? 404
            : data.name === "BAD_REQUEST"
                ? 400
                : 500;

        response.status(status).send({
            status: status,
            data: {},
            error: data
        });
        return;
    }

    const status: StatusCode = 200;
    response.status(status).send({
        status: status,
        data: data
    });
}

export class UserController {

    static async getUser(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        if (currentUserId(request) !== request.params.id) {
            response.sendStatus(403);
            return;
        }

        try {
            const data: UserDTO | ResponseError = await UserService.GetUserInfo(request.params.id as string);
            sendResult(response, data);
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }

    static async updateUser(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        if (currentUserId(request) !== request.params.id) {
            response.sendStatus(403);
            return;
        }

        try {
            const data: UserDTO | ResponseError = await UserService.UpdateUser(request.params.id as string, {
                name: request.body.name,
                phoneNumber: request.body.phoneNumber
            });
            sendResult(response, data);
        } catch (e: unknown) {
            response.sendStatus(500);
        }
    }
}
