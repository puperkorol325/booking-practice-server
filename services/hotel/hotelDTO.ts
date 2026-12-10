export type CityDTO = {
    id: string;
    city: string;
    country?: {
        id: string;
        name: string;
    };
};

export type HotelTypeDTO = {
    id: string;
    type: string;
};

export type HotelListItem = {
    id: string;
    name: string;
    description?: string;
    address: string;
    rating: number;
    city?: CityDTO;
    type?: HotelTypeDTO;
};

export type HotelPhotoDTO = {
    id: string;
    title: string;
    url: string;
};

export type FeatureDTO = {
    id: string;
    title: string;
    isExtra: boolean;
};

export type HotelDetails = HotelListItem & {
    photos: HotelPhotoDTO[];
    features: FeatureDTO[];
    reviewsAverage: number | null;
};

export type RoomDTO = {
    id: string;
    roomNumber: number;
    isAvaible: boolean;
};

export type RoomTypeDTO = {
    id: string;
    title: string;
    capacity: number;
    price: number;
    rooms: RoomDTO[];
};

export type ReviewDTO = {
    id: string;
    user: string;
    userName?: string;
    hotel: string;
    text?: string;
    rating: number;
    date?: string;
};
