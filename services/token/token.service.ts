import { pb } from "../../lib/pocketbase";

export default class TokenService {

    static async CreateNewRefreshToken(refreshToken: string): Promise<boolean> {
        try {
            await pb.collection("REFRESH_TOKENS").create({
                TOKEN: refreshToken
            });

            return true;
        }catch (e: unknown) {
            throw e;
        }
    }

    static async isRefreshTokenExists(refreshToken: string): Promise<boolean> {
        try {
            const token = await pb.collection("REFRESH_TOKENS").getFirstListItem(
                pb.filter("TOKEN = {:token}", {token: refreshToken})
            );

            return token ? true : false;
        }catch (e: unknown) {
            throw e;
        }
    }
}