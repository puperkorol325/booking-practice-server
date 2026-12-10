import { StatusCode } from "./StatusCode";

export type ResponseMessage<T> = {
    status?: StatusCode;
    data?: T | any;
    error?: string;
}