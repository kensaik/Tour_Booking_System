import { hasStatus } from "./status";

// The server decides the fee: backend/src/services/cancellation_service.py
export const CANCELLATION_FEES = [
  { when: "Từ 15 ngày trở lên", percent: 10 },
  { when: "8 đến 14 ngày", percent: 50 },
  { when: "6 đến 7 ngày", percent: 70 },
  { when: "Từ 5 ngày trở xuống", percent: 100 },
];

export interface CancellationQuote {
  can_cancel: boolean;
  error: string | null;
  days_before: number;
  paid_amount: number;
  fee_percent: number;
  fee_amount: number;
  refund_amount: number;
}

export interface BookingCancellation {
  cancelled_by?: string; // "GUEST" or "COMPANY"
  paid_amount: number;
  fee_percent: number;
  fee_amount: number;
  refund_amount: number;
  refund_status: string;
  cancelled_at: string; // UTC, without the trailing Z
  refunded_at?: string | null;
}

export function canCancelBooking(booking: {
  booking_status?: string;
  departure?: { start_date: string };
}): boolean {
  return (
    hasStatus(booking.booking_status, "pending", "confirmed") &&
    !!booking.departure &&
    new Date(booking.departure.start_date) > new Date()
  );
}

export function cancelledByCompany(cancellation: BookingCancellation): boolean {
  return hasStatus(cancellation.cancelled_by, "company");
}

export function refundLabel(cancellation: BookingCancellation): string {
  if (hasStatus(cancellation.refund_status, "refunded")) return "Đã hoàn tiền";
  if (hasStatus(cancellation.refund_status, "pending")) return "Chờ công ty hoàn tiền";
  return "Không có khoản cần hoàn";
}
