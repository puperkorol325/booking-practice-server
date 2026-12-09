import "dotenv/config";
import PocketBase from "pocketbase";

const PB_URL = process.env.PB_URL || "http://127.0.0.1:8084";

export const pb = new PocketBase(PB_URL);

export async function connectPocketBase(): Promise<void> {
    const email = process.env.PB_ADMIN_EMAIL;
    const password = process.env.PB_ADMIN_PASSWORD;

    if (!email || !password) {
        throw new Error("PB_ADMIN_EMAIL and PB_ADMIN_PASSWORD must be set");
    }

    await pb.collection("_superusers").authWithPassword(email, password);
    pb.autoCancellation(false);
}
