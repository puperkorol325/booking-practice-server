import { NextFunction, Request, Response } from "express";
import jwt from "jsonwebtoken";
import "dotenv/config";

function authenticateToken(req: Request, res: Response, next: NextFunction) {
    const authHeader: string | undefined = req.headers['authorization'];
    const token: string | undefined = authHeader && authHeader.split(' ')[1];

    if (token) {
        jwt.verify(token, process.env.ACCESS_TOKEN_SECRET as string, (err, sub) => {
            if (err) res.sendStatus(403);
            else {
                const userId: string | undefined = (sub as { id: string}).id;
                if (userId) {
                    (req as any).userID = userId;
                    next();
                }else {
                    res.sendStatus(403);
                }
            };
        });
    }else {
        res.sendStatus(401);
    } 
}

export default authenticateToken;