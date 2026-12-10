import { ClientResponseError } from "pocketbase";
import { pb } from "../../lib/pocketbase";
import { ResponseError } from "../../types/ResponseError";
import {
    FeatureDTO,
    HotelDetails,
    HotelListItem,
    HotelPhotoDTO,
    ReviewDTO,
    RoomTypeDTO
} from "./hotelDTO";

type CountryRecord = {
    id: string;
    name: string;
};

type CityRecord = {
    id: string;
    city: string;
    country: string;
    expand?: {
        country?: CountryRecord;
    };
};

type HotelTypeRecord = {
    id: string;
    type: string;
};

type HotelRecord = {
    id: string;
    name: string;
    description?: string;
    address: string;
    city: string;
    type: string;
    rating: number;
    expand?: {
        city?: CityRecord;
        type?: HotelTypeRecord;
    };
};

type PhotoRecord = {
    id: string;
    title: string;
    photo: string | string[];
    hotel: string;
};

type FeatureRecord = {
    id: string;
    title: string;
    isExtra: boolean;
};

type HotelFeatureRecord = {
    hotel: string;
    feature: string;
    expand?: {
        feature?: FeatureRecord;
    };
};

type RoomTypeRecord = {
    id: string;
    title: string;
    relation: string;
    capacity: number;
    price: number;
};

type RoomRecord = {
    id: string;
    type: string;
    roomNumber: number;
    isAvaible: boolean;
};

type ReviewRecord = {
    id: string;
    user: string;
    hotel: string;
    text?: string;
    rating: number;
    date?: string;
    expand?: {
        user?: {
            id: string;
            name?: string;
        };
    };
};

export type HotelSearchQuery = {
    city?: string;
    country?: string;
    type?: string;
    minRating?: number;
    maxRating?: number;
    feature?: string;
    guests?: number;
    minPrice?: number;
    maxPrice?: number;
};

function mapHotel(record: HotelRecord): HotelListItem {
    const city = record.expand?.city;
    const country = city?.expand?.country;

    return {
        id: record.id,
        name: record.name,
        description: record.description,
        address: record.address,
        rating: record.rating,
        city: city ? {
            id: city.id,
            city: city.city,
            country: country ? { id: country.id, name: country.name } : undefined
        } : undefined,
        type: record.expand?.type ? {
            id: record.expand.type.id,
            type: record.expand.type.type
        } : undefined
    };
}

function photoUrl(record: PhotoRecord): string {
    const filename = Array.isArray(record.photo) ? record.photo[0] : record.photo;
    return filename ? pb.files.getURL(record, filename) : "";
}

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

export class HotelService {

    static async Search(query: HotelSearchQuery): Promise<HotelListItem[]> {
        const hotels = await pb.collection("Hotel").getFullList<HotelRecord>({
            expand: "city.country,type",
            sort: "name"
        });

        const roomTypes = query.guests !== undefined || query.minPrice !== undefined || query.maxPrice !== undefined
            ? await pb.collection("RoomType").getFullList<RoomTypeRecord>()
            : null;

        const hotelFeatures = query.feature
            ? await pb.collection("HotelFeature").getFullList<HotelFeatureRecord>({
                filter: pb.filter("feature = {:feature}", { feature: query.feature })
            })
            : null;

        return hotels.filter((hotel) => {
            const city = hotel.expand?.city;
            const country = city?.expand?.country;

            if (query.city && city?.id !== query.city && city?.city !== query.city) {
                return false;
            }
            if (query.country && country?.id !== query.country && country?.name !== query.country) {
                return false;
            }
            if (query.type && hotel.type !== query.type && hotel.expand?.type?.id !== query.type && hotel.expand?.type?.type !== query.type) {
                return false;
            }
            if (query.minRating !== undefined && hotel.rating < query.minRating) {
                return false;
            }
            if (query.maxRating !== undefined && hotel.rating > query.maxRating) {
                return false;
            }
            if (hotelFeatures && !hotelFeatures.some((link) => link.hotel === hotel.id)) {
                return false;
            }
            if (roomTypes) {
                const matches = roomTypes.some((roomType) =>
                    roomType.relation === hotel.id &&
                    (query.guests === undefined || roomType.capacity >= query.guests) &&
                    (query.minPrice === undefined || roomType.price >= query.minPrice) &&
                    (query.maxPrice === undefined || roomType.price <= query.maxPrice)
                );
                if (!matches) {
                    return false;
                }
            }

            return true;
        }).map(mapHotel);
    }

    static async GetHotel(id: string): Promise<HotelDetails | ResponseError> {
        try {
            const hotel = await pb.collection("Hotel").getOne<HotelRecord>(id, {
                expand: "city.country,type"
            });
            const photos = await pb.collection("HotelPhoto").getFullList<PhotoRecord>({
                filter: pb.filter("hotel = {:hotel}", { hotel: id })
            });
            const links = await pb.collection("HotelFeature").getFullList<HotelFeatureRecord>({
                filter: pb.filter("hotel = {:hotel}", { hotel: id }),
                expand: "feature"
            });
            const reviews = await pb.collection("Review").getFullList<ReviewRecord>({
                filter: pb.filter("hotel = {:hotel}", { hotel: id })
            });

            const features: FeatureDTO[] = links.flatMap((link) => {
                if (!link.expand?.feature) {
                    return [];
                }
                return [{
                    id: link.expand.feature.id,
                    title: link.expand.feature.title,
                    isExtra: link.expand.feature.isExtra
                }];
            });

            const photoDtos: HotelPhotoDTO[] = photos.map((photo) => ({
                id: photo.id,
                title: photo.title,
                url: photoUrl(photo)
            }));

            return {
                ...mapHotel(hotel),
                photos: photoDtos,
                features: features,
                reviewsAverage: reviews.length
                    ? reviews.reduce((sum, review) => sum + Number(review.rating), 0) / reviews.length
                    : null
            };
        } catch (e: unknown) {
            if (e instanceof ClientResponseError && e.status === 404) {
                return { name: "NOT_FOUND", text: "Отель не найден" };
            }
            return { name: "DB_ERROR", text: "Something went wrong, try again later" };
        }
    }

    static async GetRooms(hotelId: string): Promise<RoomTypeDTO[] | ResponseError> {
        try {
            await pb.collection("Hotel").getOne(hotelId);
        } catch (e: unknown) {
            if (e instanceof ClientResponseError && e.status === 404) {
                return { name: "NOT_FOUND", text: "Отель не найден" };
            }
            return { name: "DB_ERROR", text: "Something went wrong, try again later" };
        }

        const types = await pb.collection("RoomType").getFullList<RoomTypeRecord>({
            filter: pb.filter("relation = {:hotel}", { hotel: hotelId }),
            sort: "price"
        });
        const rooms = await pb.collection("Room").getFullList<RoomRecord>({
            sort: "roomNumber"
        });

        return types.map((roomType) => ({
            id: roomType.id,
            title: roomType.title,
            capacity: roomType.capacity,
            price: roomType.price,
            rooms: rooms
                .filter((room) => room.type === roomType.id)
                .map((room) => ({
                    id: room.id,
                    roomNumber: room.roomNumber,
                    isAvaible: room.isAvaible
                }))
        }));
    }

    static async GetReviews(hotelId: string): Promise<ReviewDTO[] | ResponseError> {
        try {
            await pb.collection("Hotel").getOne(hotelId);
        } catch (e: unknown) {
            if (e instanceof ClientResponseError && e.status === 404) {
                return { name: "NOT_FOUND", text: "Отель не найден" };
            }
            return { name: "DB_ERROR", text: "Something went wrong, try again later" };
        }

        const reviews = await pb.collection("Review").getFullList<ReviewRecord>({
            filter: pb.filter("hotel = {:hotel}", { hotel: hotelId }),
            expand: "user",
            sort: "-date"
        });

        return reviews.map(mapReview);
    }
}
