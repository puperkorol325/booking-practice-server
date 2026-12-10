import { ClientResponseError } from "pocketbase";
import { pb } from "../../lib/pocketbase";
import { ResponseError } from "../../types/ResponseError";
import { UserDTO } from "./userDTO";
import { ResponseMessage } from "../../types/ResponseMessage";
import { StatusCode } from "../../types/StatusCode";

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
        } catch (e) {

            return {
                name: "DB_ERROR",
                text: "Something went wrong, try again later"
            };
        }
    }

    static async CreateNewUser(email: string, password: string, name: string): Promise<string | null> {
        try {
            if (email && password && name) {

                const newUser = await pb.collection("users").create({
                    email: email,
                    password: password,
                    passwordConfirm: password,
                    name: name
                });

                return newUser.id;
            } else {

                return null;
            }
        }catch (e: unknown) {
            throw e;
        }
    }
}
