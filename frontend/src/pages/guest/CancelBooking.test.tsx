import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route } from "react-router-dom";
import { renderWithProviders } from "@/test/render-with-providers";

vi.mock("@/services/guest.service", () => ({
  GuestService: {
    getBookingDetail: vi.fn(),
    getCancellationQuote: vi.fn(),
    cancelBooking: vi.fn(),
  },
}));

import { GuestService } from "@/services/guest.service";
import BookingDetailPage from "./BookingDetailPage";

const booking = {
  id: 7,
  booking_status: "CONFIRMED",
  payment_status: "FULLY_PAID",
  num_people: 2,
  total_price: 2000000,
  created_at: "2026-05-01T00:00:00",
  tour: { id: 1, name: "Tour Đà Lạt" },
  departure: { id: 9, start_date: "2999-06-01T00:00:00" },
  cancellation: null,
};
const quote = {
  can_cancel: true,
  error: null,
  days_before: 10,
  paid_amount: 2000000,
  fee_percent: 50,
  fee_amount: 1000000,
  refund_amount: 1000000,
};
const lateQuote = {
  ...quote,
  days_before: 7,
  fee_percent: 70,
  fee_amount: 1400000,
  refund_amount: 600000,
};

const openDialog = async () => {
  const user = userEvent.setup();
  renderWithProviders(
    <Routes>
      <Route path="/bookings/:id" element={<BookingDetailPage />} />
    </Routes>,
    { route: "/bookings/7" },
  );
  await user.click(await screen.findByRole("button", { name: "Hủy đơn" }));
  return user;
};

describe("cancelling a booking", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(GuestService.getBookingDetail).mockResolvedValue({ booking });
    vi.mocked(GuestService.getCancellationQuote).mockResolvedValue({ quote });
  });

  it("shows the refund first, then cancels with that amount", async () => {
    vi.mocked(GuestService.cancelBooking).mockResolvedValue({});
    const user = await openDialog();

    expect(await screen.findByText("Bạn được hoàn")).toBeInTheDocument();
    expect(screen.getByText(/phí hủy 50% \(trước 10 ngày\)/i)).toBeInTheDocument();
    expect(GuestService.cancelBooking).not.toHaveBeenCalled();

    vi.mocked(GuestService.getBookingDetail).mockResolvedValue({
      booking: {
        ...booking,
        booking_status: "CANCELLED",
        cancellation: { ...quote, refund_status: "PENDING", cancelled_at: "2026-12-25T00:00:00" },
      },
    });
    await user.click(screen.getByRole("button", { name: /xác nhận hủy đơn/i }));

    expect(await screen.findByText("Bạn đã hủy đơn này")).toBeInTheDocument();
    expect(screen.getByText("Chờ công ty hoàn tiền")).toBeInTheDocument();
    expect(GuestService.cancelBooking).toHaveBeenCalledWith(7, 1000000);
    expect(screen.queryByRole("button", { name: "Hủy đơn" })).not.toBeInTheDocument();
  });

  it("shows the new amount and asks again when the refund has changed", async () => {
    vi.mocked(GuestService.cancelBooking).mockRejectedValueOnce({
      response: { status: 409, data: { message: "Số tiền hoàn vừa thay đổi.", quote: lateQuote } },
    });
    const user = await openDialog();
    await user.click(await screen.findByRole("button", { name: /xác nhận hủy đơn/i }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/vừa thay đổi/i);
    expect(screen.getByText(/phí hủy 70%/i)).toBeInTheDocument();

    vi.mocked(GuestService.cancelBooking).mockResolvedValue({});
    await user.click(screen.getByRole("button", { name: /xác nhận hủy đơn/i }));
    expect(GuestService.cancelBooking).toHaveBeenLastCalledWith(7, 600000);
  });

  it("says an unpaid booking is free to cancel", async () => {
    vi.mocked(GuestService.getCancellationQuote).mockResolvedValue({
      quote: { ...quote, paid_amount: 0, fee_percent: 0, fee_amount: 0, refund_amount: 0 },
    });
    await openDialog();
    expect(await screen.findByText(/hủy miễn phí\.$/i)).toBeInTheDocument();
  });

  it("offers no confirmation when the server refuses or cannot be reached", async () => {
    vi.mocked(GuestService.getCancellationQuote).mockRejectedValue(new Error("x"));
    await openDialog();
    expect(await screen.findByRole("alert")).toHaveTextContent(/không tính được/i);
    expect(screen.queryByRole("button", { name: /xác nhận hủy/i })).not.toBeInTheDocument();
  });

  it("keeps the booking when the guest changes their mind", async () => {
    const user = await openDialog();
    await user.click(await screen.findByRole("button", { name: /giữ lại đơn/i }));
    expect(screen.queryByText("Bạn được hoàn")).not.toBeInTheDocument();
    expect(GuestService.cancelBooking).not.toHaveBeenCalled();
  });

  it("says when it was the company that cancelled", async () => {
    vi.mocked(GuestService.getBookingDetail).mockResolvedValue({
      booking: {
        ...booking,
        booking_status: "CANCELLED",
        cancellation: {
          cancelled_by: "COMPANY",
          paid_amount: 2000000,
          fee_percent: 0,
          fee_amount: 0,
          refund_amount: 2000000,
          refund_status: "PENDING",
          cancelled_at: "2026-12-25T00:00:00",
        },
      },
    });
    renderWithProviders(
      <Routes>
        <Route path="/bookings/:id" element={<BookingDetailPage />} />
      </Routes>,
      { route: "/bookings/7" },
    );

    expect(await screen.findByText(/công ty đã hủy đơn này/i)).toBeInTheDocument();
    expect(screen.queryByText("Bạn đã hủy đơn này")).not.toBeInTheDocument();
    expect(screen.queryByText("Phí hủy")).not.toBeInTheDocument();
    expect(screen.getByText("Chờ công ty hoàn tiền")).toBeInTheDocument();
  });
});
