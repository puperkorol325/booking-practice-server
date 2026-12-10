import jwt from "jsonwebtoken";
import "dotenv/config";

function signToken(userId: string): string {
    const accessToken: string = jwt.sign({ id: userId }, process.env.ACCESS_TOKEN_SECRET as string, { expiresIn: "30m" });
    return accessToken;
}

export default signToken;