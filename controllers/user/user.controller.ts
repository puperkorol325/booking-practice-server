import { NextFunction, Request, Response } from "express";
import { UserDTO } from "../../services/user/userDTO";
import { UserService } from "../../services/user/user.service";
import { ResponseError } from "../../types/ResponseError";
import { StatusCode } from "../../types/StatusCode";

export class UserController {

    static async getUser(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            const data: UserDTO | ResponseError = await UserService.GetUserInfo(request.params.id as string);

            if ("text" in data) {
                const status: StatusCode = 403;
                response.status(status).send(data);
            }else {
                const status: StatusCode = 200;
                response.status(status).send(data);
            }
        }catch (e: any) {
            const status: StatusCode = 500;
            response.status(status).send();
        }
    }
}