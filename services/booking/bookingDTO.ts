export type QuoteDTO = {
    nights: number;
    price: number;
    extras: {
        id: string;
        title: string;
        isExtra: boolean;
    }[];
    discount: 0;
    total: number;
    guestsNumber: number;
    date_in: string;
    date_out: string;
    hotel: string;
    roomType: string;
};

export type BookingDTO = {
    id: string;
    user: string;
    hotel: string;
    hotelName?: string;
    date_in: string;
    date_out?: string;
    guestsNumber: number;
    status?: string;
    total?: number;
    dateCreated?: string;
    features: {
        id: string;
        title: string;
    }[];
};
