import { NextFunction, Request, Response } from "express";

export default class AuthController {

    static async registration(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {

    }

    static async login(
        request: Request,
        response: Response,
        next?: NextFunction
    ): Promise<void> {

    }
}