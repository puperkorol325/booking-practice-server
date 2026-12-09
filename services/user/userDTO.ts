import { File } from "node:buffer";

export type UserDTO =  {
    id: string;
    password?: string;
    tokenKey?: string;
    email?: string;
    name?: string;
    avatarURL?: string;
    phoneNumber?: string;
    createdAt?: Date;
}