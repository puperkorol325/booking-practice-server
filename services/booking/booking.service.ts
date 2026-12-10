import { ClientResponseError } from "pocketbase";
import { pb } from "../../lib/pocketbase";
import { ResponseError } from "../../types/ResponseError";
import { BookingDTO, QuoteDTO } from "./bookingDTO";

type RoomTypeRecord = {
    id: string;
    title: string;
    relation: string;
    capacity: number;
    price: number;
};

type FeatureRecord = {
    id: string;
    title: string;
    isExtra: boolean;
};

type BookingRecord = {
    id: string;
    user: string;
    hotel: string;
    date_in: string;
    date_out?: string;
    guestsNumber: number;
    status: string;
    total?: number;
    dateCreated?: string;
    expand?: {
        hotel?: { id: string; name: string };
        status?: { id: string; status: string };
    };
};

type BookingFeatureRecord = {
    id: string;
    relation: string;
    feature: string;
    expand?: {
        feature?: FeatureRecord;
    };
};

export type BookingInput = {
    hotel?: string;
    roomType?: string;
    date_in?: string;
    date_out?: string;
    guestsNumber?: number;
    features?: string[];
};

function nightsBetween(dateIn: string, dateOut: string): number | null {
    const start = new Date(dateIn);
    const end = new Date(dateOut);

    if (Number.isNaN(start.getTime()) || Number.isNaN(end.getTime()) || end <= start) {
        return null;
    }

    return Math.max(1, Math.ceil((end.getTime() - start.getTime()) / 86_400_000));
}

async function statusId(status: string): Promise<string> {
    try {
        const record = await pb.collection("BookingStatus").getFirstListItem(
            pb.filter("status = {:status}", { status })
        );
        return record.id;
    } catch (e: unknown) {
        const created = await pb.collection("BookingStatus").create({ status });
        return created.id;
    }
}

async function loadFeatures(ids: string[]): Promise<FeatureRecord[] | null> {
    if (ids.length === 0) {
        return [];
    }

    const filter = ids.map((_, index) => `id = {:id${index}}`).join(" || ");
    const params: Record<string, string> = {};
    ids.forEach((id, index) => {
        params[`id${index}`] = id;
    });

    const records = await pb.collection("Feature").getFullList<FeatureRecord>({
        filter: pb.filter(filter, params)
    });

    return records.length === ids.length ? records : null;
}

function mapBooking(record: BookingRecord, features: BookingFeatureRecord[]): BookingDTO {
    return {
        id: record.id,
        user: record.user,
        hotel: record.hotel,
        hotelName: record.expand?.hotel?.name,
        date_in: record.date_in,
        date_out: record.date_out,
        guestsNumber: record.guestsNumber,
        status: record.expand?.status?.status,
        total: record.total,
        dateCreated: record.dateCreated,
        features: features.flatMap((link) => {
            if (!link.expand?.feature) {
                return [];
            }
            return [{
                id: link.expand.feature.id,
                title: link.expand.feature.title
            }];
        })
    };
}

export class BookingService {

    static async Quote(input: BookingInput): Promise<QuoteDTO | ResponseError> {
        if (!input.hotel || !input.roomType || !input.date_in || !input.date_out || input.guestsNumber === undefined) {
            return { name: "BAD_REQUEST", text: "Заполните отель, категорию, даты и число гостей" };
        }

        const nights = nightsBetween(input.date_in, input.date_out);
        if (nights === null) {
            return { name: "BAD_REQUEST", text: "Дата выезда должна быть позже даты заезда" };
        }
        if (input.guestsNumber < 1 || input.guestsNumber > 24) {
            return { name: "BAD_REQUEST", text: "Число гостей должно быть от 1 до 24" };
        }

        let roomType: RoomTypeRecord;
        try {
            roomType = await pb.collection("RoomType").getOne<RoomTypeRecord>(input.roomType);
        } catch (e: unknown) {
            if (e instanceof ClientResponseError && e.status === 404) {
                return { name: "NOT_FOUND", text: "Категория номера не найдена" };
            }
            return { name: "DB_ERROR", text: "Something went wrong, try again later" };
        }

        if (roomType.relation !== input.hotel) {
            return { name: "BAD_REQUEST", text: "Категория не относится к этому отелю" };
        }
        if (input.guestsNumber > roomType.capacity) {
            return { name: "BAD_REQUEST", text: "В номере недостаточно мест" };
        }

        const featureIds = Array.isArray(input.features) ? input.features : [];
        const features = await loadFeatures(featureIds);
        if (!features) {
            return { name: "BAD_REQUEST", text: "Одна из дополнительных услуг не найдена" };
        }

        return {
            nights: nights,
            price: roomType.price,
            extras: features.map((feature) => ({
                id: feature.id,
                title: feature.title,
                isExtra: feature.isExtra
            })),
            discount: 0,
            total: nights * roomType.price,
            guestsNumber: input.guestsNumber,
            date_in: input.date_in,
            date_out: input.date_out,
            hotel: input.hotel,
            roomType: input.roomType
        };
    }

    static async Create(userId: string, input: BookingInput): Promise<BookingDTO | ResponseError> {
        const quote = await BookingService.Quote(input);
        if ("text" in quote) {
            return quote;
        }

        const confirmed = await statusId("confirmed");
        const booking = await pb.collection("Booking").create<BookingRecord>({
            user: userId,
            hotel: quote.hotel,
            date_in: quote.date_in,
            date_out: quote.date_out,
            guestsNumber: quote.guestsNumber,
            status: confirmed,
            total: quote.total
        });

        for (const feature of quote.extras) {
            await pb.collection("BookingFeature").create({
                relation: booking.id,
                feature: feature.id
            });
        }

        return BookingService.GetOne(userId, booking.id);
    }

    static async List(userId: string): Promise<BookingDTO[]> {
        const bookings = await pb.collection("Booking").getFullList<BookingRecord>({
            filter: pb.filter("user = {:user}", { user: userId }),
            expand: "hotel,status",
            sort: "-dateCreated"
        });
        const links = await pb.collection("BookingFeature").getFullList<BookingFeatureRecord>({
            expand: "feature"
        });

        return bookings.map((booking) => mapBooking(
            booking,
            links.filter((link) => link.relation === booking.id)
        ));
    }

    static async GetOne(userId: string, id: string): Promise<BookingDTO | ResponseError> {
        try {
            const booking = await pb.collection("Booking").getOne<BookingRecord>(id, {
                expand: "hotel,status"
            });

            if (booking.user !== userId) {
                return { name: "FORBIDDEN", text: "Это не ваша бронь" };
            }

            const links = await pb.collection("BookingFeature").getFullList<BookingFeatureRecord>({
                filter: pb.filter("relation = {:booking}", { booking: id }),
                expand: "feature"
            });

            return mapBooking(booking, links);
        } catch (e: unknown) {
            if (e instanceof ClientResponseError && e.status === 404) {
                return { name: "NOT_FOUND", text: "Бронь не найдена" };
            }
            return { name: "DB_ERROR", text: "Something went wrong, try again later" };
        }
    }

    static async Cancel(userId: string, id: string): Promise<BookingDTO | ResponseError> {
        const existing = await BookingService.GetOne(userId, id);
        if ("text" in existing) {
            return existing;
        }

        const cancelled = await statusId("cancelled");
        await pb.collection("Booking").update(id, { status: cancelled });
        return BookingService.GetOne(userId, id);
    }
}
