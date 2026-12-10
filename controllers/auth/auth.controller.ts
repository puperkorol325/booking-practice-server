import { NextFunction, Request, Response } from "express";
import { UserDTO } from "../../services/user/userDTO";
import { userAuth } from "../../services/user/userAuth";
import { pb } from "../../lib/pocketbase";
import { StatusCode } from "../../types/StatusCode";
import { error } from "node:console";
import { UserService } from "../../services/user/user.service";
import jwt from "jsonwebtoken";
import signToken from "../../middleware/jwt/signToken";

export default class AuthController {

    static async registration(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            const newUserId: string | null = await UserService.CreateNewUser(
                request.body.email,
                request.body.password,
                request.body.name
            );

            if (newUserId) {
                const token: string = signToken(newUserId);

                const status: StatusCode = 201;

                response.status(status).send({
                    status: status,
                    data: {
                        token: token
                    },
                });
            }else {
                const status: StatusCode = 400;

                response.status(status).send({
                    status: status,
                    data: {},
                    error: {
                        name: "Bad Request",
                        text: "Проверьте логин и пароль!"
                    }
                });
            }
        }catch (e: unknown) {
            const status: StatusCode = 500;

            response.status(status).send({
                status: status,
                data: {},
                error: {
                    name: "Internal Server Error",
                    text: "Проверьте логин и пароль!"
                }
            });
        }
    }

    static async login(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {

    }
}