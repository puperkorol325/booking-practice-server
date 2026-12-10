import { NextFunction, Request, Response } from "express";
import { UserDTO } from "../../services/user/userDTO";
import { pb } from "../../lib/pocketbase";
import { StatusCode } from "../../types/StatusCode";
import { error } from "node:console";
import { UserService } from "../../services/user/user.service";
import jwt from "jsonwebtoken";
import signToken from "../../middleware/jwt/signToken";
import signRefreshToken from "../../middleware/jwt/signRefreshToken";
import TokenService from "../../services/token/token.service";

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
                const refreshToken: string = signRefreshToken(newUserId);

                await TokenService.CreateNewRefreshToken(refreshToken);

                const status: StatusCode = 201;

                response.status(status).send({
                    status: status,
                    data: {
                        status: status,
                        data: {
                            ACCESS_TOKEN: token,
                            REFRESH_TOKEN: refreshToken
                        }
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