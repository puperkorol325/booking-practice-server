import PocketBase, { ClientResponseError } from "pocketbase";
import { pb } from "../../lib/pocketbase";
import { ResponseError } from "../../types/ResponseError";
import { UserDTO } from "./userDTO";

type UserRecord = {
    id: string;
    email?: string;
    name?: string;
    avatar?: string;
    phoneNumber?: string;
    created?: string;
};

function mapUser(record: UserRecord): UserDTO {
    return {
        id: record.id,
        email: record.email,
        name: record.name,
        phoneNumber: record.phoneNumber,
        avatarURL: record.avatar ? pb.files.getURL(record, record.avatar) : undefined,
        createdAt: record.created ? new Date(record.created) : undefined,
    };
}

export class UserService {

    static async GetUserInfo(id: string): Promise<UserDTO | ResponseError> {
        try {
            const user = await pb.collection("users").getOne<UserRecord>(id);

            return mapUser(user);
        } catch (e: unknown) {
            if (e instanceof ClientResponseError && e.status === 404) {
                return {
                    name: "NOT_FOUND",
                    text: "Пользователь не найден"
                };
            }

            return {
                name: "DB_ERROR",
                text: "Something went wrong, try again later"
            };
        }
    }

    static async UpdateUser(
        id: string,
        fields: { name?: string; phoneNumber?: string }
    ): Promise<UserDTO | ResponseError> {
        const payload: { name?: string; phoneNumber?: string } = {};

        if (fields.name) {
            payload.name = fields.name;
        }
        if (fields.phoneNumber) {
            payload.phoneNumber = fields.phoneNumber;
        }
        if (!payload.name && !payload.phoneNumber) {
            return {
                name: "BAD_REQUEST",
                text: "Нет полей для обновления"
            };
        }

        try {
            const user = await pb.collection("users").update<UserRecord>(id, payload);
            return mapUser(user);
        } catch (e: unknown) {
            if (e instanceof ClientResponseError && e.status === 404) {
                return {
                    name: "NOT_FOUND",
                    text: "Пользователь не найден"
                };
            }

            return {
                name: "DB_ERROR",
                text: "Something went wrong, try again later"
            };
        }
    }

    static async CreateNewUser(
        email: string,
        password: string,
        name: string,
        phoneNumber?: string
    ): Promise<string | null> {
        try {
            if (email && password && name) {
                const newUser = await pb.collection("users").create({
                    email: email,
                    password: password,
                    passwordConfirm: password,
                    name: name,
                    phoneNumber: phoneNumber || undefined,
                    emailVisibility: true,
                    verified: true
                });

                return newUser.id;
            }

            return null;
        } catch (e: unknown) {
            throw e;
        }
    }

    static async LoginUser(email: string, password: string): Promise<UserDTO | null> {
        if (!email || !password) {
            return null;
        }

        const client = new PocketBase(process.env.PB_URL || "http://127.0.0.1:8084");
        client.autoCancellation(false);

        try {
            const auth = await client.collection("users").authWithPassword(email, password);
            client.authStore.clear();
            return mapUser(auth.record);
        } catch (e: unknown) {
            client.authStore.clear();
            return null;
        }
    }
}
