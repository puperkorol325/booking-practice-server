import { ClientResponseError } from "pocketbase";
import { pb } from "../../lib/pocketbase";
import { ResponseError } from "../../types/ResponseError";
import { ReviewDTO } from "../hotel/hotelDTO";

type ReviewRecord = {
    id: string;
    user: string;
    hotel: string;
    text?: string;
    rating: number;
    date?: string;
    expand?: {
        user?: {
            name?: string;
        };
    };
};

function mapReview(record: ReviewRecord): ReviewDTO {
    return {
        id: record.id,
        user: record.user,
        userName: record.expand?.user?.name,
        hotel: record.hotel,
        text: record.text,
        rating: record.rating,
        date: record.date
    };
}

export class ReviewService {

    static async Create(
        userId: string,
        hotel: string,
        text: string | undefined,
        rating: number
    ): Promise<ReviewDTO | ResponseError> {
        if (!hotel || rating === undefined || rating < 0 || rating > 6) {
            return { name: "BAD_REQUEST", text: "Проверьте отель и рейтинг от 0 до 6" };
        }

        try {
            await pb.collection("Hotel").getOne(hotel);
        } catch (e: unknown) {
            if (e instanceof ClientResponseError && e.status === 404) {
                return { name: "NOT_FOUND", text: "Отель не найден" };
            }
            return { name: "DB_ERROR", text: "Something went wrong, try again later" };
        }

        const review = await pb.collection("Review").create<ReviewRecord>({
            user: userId,
            hotel: hotel,
            text: text ?? "",
            rating: rating
        });

        const reviews = await pb.collection("Review").getFullList<ReviewRecord>({
            filter: pb.filter("hotel = {:hotel}", { hotel })
        });
        const average = reviews.reduce((sum, item) => sum + Number(item.rating), 0) / reviews.length;
        const rounded = Math.round(average * 10) / 10;

        try {
            await pb.collection("Hotel").update(hotel, { rating: rounded });
        } catch (e: unknown) {
            await pb.collection("Hotel").update(hotel, { rating: Math.round(average) });
        }

        const stored = await pb.collection("Review").getOne<ReviewRecord>(review.id, {
            expand: "user"
        });
        return mapReview(stored);
    }
}
