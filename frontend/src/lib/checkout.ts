const FALLBACK_IMAGE =
  "https://images.unsplash.com/photo-1528127269322-539801943592?w=400&h=300&fit=crop";

export interface CheckoutState {
  tour: {
    id: number | string;
    name: string;
    image: string;
    duration?: string;
  };
  departure: {
    id: number | string;
    start_date: string;
  };
  guests: number;
  pricePerPerson: number;
  // Set once the booking exists, so a refresh resumes payment instead of booking again.
  bookingId?: number;
  totalAmount?: number;
  isPaid?: boolean;
}

export interface PayableBooking {
  id: number;
  num_people: number;
  total_price: number;
  tour?: { id: number; name: string; image_url?: string | null };
  departure?: { id: number; start_date: string };
}

export function resumeCheckoutState(booking: PayableBooking): CheckoutState {
  return {
    tour: {
      id: booking.tour?.id ?? "",
      name: booking.tour?.name ?? "",
      image: booking.tour?.image_url || FALLBACK_IMAGE,
    },
    departure: {
      id: booking.departure?.id ?? "",
      start_date: booking.departure?.start_date ?? "",
    },
    guests: booking.num_people,
    pricePerPerson: booking.total_price / booking.num_people,
    bookingId: booking.id,
    totalAmount: booking.total_price,
  };
}
