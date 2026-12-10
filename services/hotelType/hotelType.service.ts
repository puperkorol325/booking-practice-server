import { pb } from "../../lib/pocketbase";

export class HotelTypeService {

    static async GetHotelTypes() {
        return pb.collection("HotelType").getFullList({ sort: "type" });
    }
}
