import { NextFunction, Request, Response } from "express";
import { StatusCode } from "../../types/StatusCode";
import { UserService } from "../../services/user/user.service";
import signToken from "../../middleware/jwt/signToken";
import signRefreshToken from "../../middleware/jwt/signRefreshToken";
import TokenService from "../../services/token/token.service";

export default class AuthController {

    private static async issueTokens(response: Response, userId: string, status: StatusCode): Promise<void> {
        const token: string = signToken(userId);
        const refreshToken: string = signRefreshToken(userId);

        await TokenService.CreateNewRefreshToken(refreshToken);

        response.status(status).send({
            status: status,
            data: {
                ACCESS_TOKEN: token,
                REFRESH_TOKEN: refreshToken,
                userId: userId
            },
        });
    }

    static async registration(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {
        try {
            const newUserId: string | null = await UserService.CreateNewUser(
                request.body.email,
                request.body.password,
                request.body.name,
                request.body.phoneNumber
            );

            if (newUserId) {
                await AuthController.issueTokens(response, newUserId, 201);
            } else {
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
        } catch (e: unknown) {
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
        try {
            const user = await UserService.LoginUser(request.body.email, request.body.password);

            if (!user) {
                const status: StatusCode = 400;

                response.status(status).send({
                    status: status,
                    data: {},
                    error: {
                        name: "Bad Request",
                        text: "Проверьте логин и пароль!"
                    }
                });
                return;
            }

            await AuthController.issueTokens(response, user.id, 200);
        } catch (e: unknown) {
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
}
