import { pb } from "../../lib/pocketbase";

export class FeatureService {

    static async GetFeatures() {
        return pb.collection("Feature").getFullList({ sort: "title" });
    }
}
