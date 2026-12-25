import type { BookingCancellation } from "@/lib/cancellation";

export interface Destination {
  id: number;
  name: string;
  description?: string;
  image_url?: string;
}

export interface Tour {
  id: number;
  name: string;
  destination: string;
  destination_id: number;
  price: number;
  total_days: number;
  status: string;
  description?: string;
  image_url?: string;
  rating_average?: number | null;
  review_count?: number;
}

export interface Departure {
  id: number;
  tour_id: number;
  tour?: { id: number; name: string; price: number };
  start_date: string;
  end_date: string;
  total_seats: number;
  available_seats: number;
}

export interface CompanyBooking {
  id: number;
  guest_id: number;
  guest_name: string;
  guest_phone?: string;
  num_people: number;
  total_price: number;
  booking_status: string;
  payment_status: string;
  created_at: string;
  tour?: { id: number; name: string };
  departure?: { id: number; start_date: string };
  cancellation?: BookingCancellation | null;
}
