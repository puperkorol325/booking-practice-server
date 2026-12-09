import { StatusCode } from "./StatusCode";

export type ResponseMessage = {
    status: StatusCode;
    data: any;
    error?: string;
}