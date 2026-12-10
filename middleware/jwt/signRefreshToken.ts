import jwt from "jsonwebtoken";
import "dotenv/config";

function signRefreshToken(userId: string): string {
    const refreshToken: string = jwt.sign({ id: userId }, process.env.REFRESH_TOKEN_SECRET as string);
    return refreshToken;
}

export default signRefreshToken;