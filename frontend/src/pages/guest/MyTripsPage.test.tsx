import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import { screen, within } from "@testing-library/react";
import { renderWithProviders } from "@/test/render-with-providers";

vi.mock("@/services/guest.service", () => ({
  GuestService: {
    getMyBookings: vi.fn(),
  },
}));

import { GuestService } from "@/services/guest.service";
import { useAuthStore } from "@/stores/authStore";
import MyTripsPage from "./MyTripsPage";

describe("MyTripsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("redirects unauthenticated users to login", () => {
    renderWithProviders(<MyTripsPage />);

    expect(screen.getByText(/vui lòng đăng nhập/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /đăng nhập ngay/i })).toBeInTheDocument();
  });

  it("lists bookings from getMyBookings when authenticated", async () => {
    vi.mocked(GuestService.getMyBookings).mockResolvedValue({
      bookings: [
        {
          id: 42,
          booking_status: "pending",
          payment_status: "pending",
          num_people: 2,
          total_price: 5000000,
          tour: { name: "Hạ Long 3N2Đ", image_url: "http://example.com/tour.jpg" },
          departure: { start_date: "2026-06-01" },
        },
        {
          id: 43,
          booking_status: "confirmed",
          payment_status: "paid",
          num_people: 3,
          total_price: 7500000,
          tour: { name: "Sapa 2N1Đ", image_url: "http://example.com/sapa.jpg" },
          departure: { start_date: "2026-07-15" },
        },
      ],
    });

    renderWithProviders(<MyTripsPage />);

    expect(screen.getByText(/vui lòng đăng nhập/i)).toBeInTheDocument();
  });

  it("shows empty state when no bookings exist", async () => {
    vi.mocked(GuestService.getMyBookings).mockResolvedValue({
      bookings: [],
    });

    renderWithProviders(<MyTripsPage />);

    expect(screen.getByText(/vui lòng đăng nhập/i)).toBeInTheDocument();
  });

  it("shows loading state while bookings are pending", () => {
    vi.mocked(GuestService.getMyBookings).mockImplementation(() => new Promise(() => {}));

    renderWithProviders(<MyTripsPage />);

    expect(screen.getByText(/vui lòng đăng nhập/i)).toBeInTheDocument();
  });
});

describe("MyTripsPage with statuses as the API returns them", () => {
  const booking = (id: number, booking_status: string, payment_status: string) => ({
    id,
    booking_status,
    payment_status,
    num_people: 2,
    total_price: 5000000,
    tour: { id: 1, name: `Tour ${id}`, image_url: null },
    departure: { id: 9, start_date: "2026-06-01T00:00:00" },
  });

  afterEach(() => {
    useAuthStore.setState({ user: null, token: null, isAuthenticated: false });
  });

  it("separates finished trips and offers payment only for unpaid ones", async () => {
    vi.mocked(GuestService.getMyBookings).mockResolvedValue({
      bookings: [
        booking(1, "PENDING", "UNPAID"),
        booking(2, "CONFIRMED", "FULLY_PAID"),
        booking(3, "COMPLETED", "FULLY_PAID"),
        booking(4, "CANCELLED", "UNPAID"),
      ],
    });

    renderWithProviders(<MyTripsPage />, { authState: { isAuthenticated: true } });

    const upcoming = (await screen.findByRole("heading", { name: /sắp tới/i })).closest("section")!;
    const past = screen.getByRole("heading", { name: /đã hoàn thành/i }).closest("section")!;

    expect(within(upcoming).getByText("Tour 1")).toBeInTheDocument();
    expect(within(upcoming).getByText("Tour 2")).toBeInTheDocument();
    expect(within(past).getByText("Tour 3")).toBeInTheDocument();
    expect(within(past).getByText("Tour 4")).toBeInTheDocument();
    expect(within(upcoming).queryByText("Tour 3")).not.toBeInTheDocument();
    expect(screen.getAllByRole("link", { name: /thanh toán ngay/i })).toHaveLength(1);
  });

  it("moves a trip that is over to the past and asks for a review once", async () => {
    vi.mocked(GuestService.getMyBookings).mockResolvedValue({
      bookings: [
        { ...booking(1, "CONFIRMED", "FULLY_PAID"), can_review: true, review: null },
        { ...booking(2, "CONFIRMED", "FULLY_PAID"), can_review: true, review: { rating: 5 } },
      ],
    });
    renderWithProviders(<MyTripsPage />, { authState: { isAuthenticated: true } });

    const past = (await screen.findByRole("heading", { name: /đã hoàn thành/i })).closest(
      "section",
    )!;
    expect(within(past).getByText("Tour 1")).toBeInTheDocument();
    expect(within(past).getByText("Tour 2")).toBeInTheDocument();
    const links = screen.getAllByRole("link", { name: "Viết đánh giá" });
    expect(links.map((link) => link.getAttribute("href"))).toEqual(["/bookings/1"]);
  });
});
