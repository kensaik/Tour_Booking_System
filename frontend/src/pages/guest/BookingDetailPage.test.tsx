import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route } from "react-router-dom";
import { renderWithProviders } from "@/test/render-with-providers";

vi.mock("@/services/guest.service", () => ({
  GuestService: { getBookingDetail: vi.fn() },
}));

import { GuestService } from "@/services/guest.service";
import BookingDetailPage from "./BookingDetailPage";
import CheckoutPage from "./CheckoutPage";

const renderDetail = (booking_status: string, payment_status: string) => {
  vi.mocked(GuestService.getBookingDetail).mockResolvedValue({
    booking: {
      id: 7,
      booking_status,
      payment_status,
      num_people: 2,
      total_price: 3000000,
      created_at: "2026-05-01T00:00:00",
      tour: { id: 1, name: "Tour Đà Lạt", image_url: null },
      departure: { id: 9, start_date: "2026-06-01T00:00:00" },
    },
  });
  return renderWithProviders(
    <Routes>
      <Route path="/bookings/:id" element={<BookingDetailPage />} />
      <Route path="/checkout" element={<CheckoutPage />} />
    </Routes>,
    { route: "/bookings/7" },
  );
};

describe("BookingDetailPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("takes an unpaid booking to the payment step", async () => {
    const user = userEvent.setup();
    renderDetail("PENDING", "UNPAID");

    await user.click(await screen.findByRole("button", { name: /thanh toán ngay/i }));

    expect(screen.getByText(/phương thức thanh toán/i)).toBeInTheDocument();
    expect(screen.getByText("Tour Đà Lạt")).toBeInTheDocument();
  });

  it.each([
    ["CANCELLED", "UNPAID"],
    ["CONFIRMED", "FULLY_PAID"],
  ])("hides the pay button for %s / %s", async (bookingStatus, paymentStatus) => {
    renderDetail(bookingStatus, paymentStatus);

    expect(await screen.findByText("Tour Đà Lạt")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /thanh toán ngay/i })).not.toBeInTheDocument();
  });

  it("prints the booking", async () => {
    const print = vi.spyOn(window, "print").mockImplementation(() => {});
    const user = userEvent.setup();
    renderDetail("CONFIRMED", "FULLY_PAID");

    await user.click(await screen.findByRole("button", { name: /in đơn đặt tour/i }));

    expect(print).toHaveBeenCalledOnce();
    print.mockRestore();
  });
});
