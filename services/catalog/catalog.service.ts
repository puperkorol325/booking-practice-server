import { pb } from "../../lib/pocketbase";

export class CatalogService {

    static async GetCountries() {
        return pb.collection("Country").getFullList({ sort: "name" });
    }

    static async GetCities(country?: string) {
        if (!country) {
            return pb.collection("City").getFullList({ sort: "city", expand: "country" });
        }

        return pb.collection("City").getFullList({
            sort: "city",
            expand: "country",
            filter: pb.filter("country = {:country} || country.name = {:country}", { country })
        });
    }

}
