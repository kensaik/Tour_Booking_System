import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { Routes, Route } from "react-router-dom";
import { renderWithProviders } from "@/test/render-with-providers";

vi.mock("@/services/guest.service", () => ({
  GuestService: { getBookingDetail: vi.fn(), saveReview: vi.fn() },
}));
vi.mock("@/services/public.service", () => ({
  PublicService: { getTourDetail: vi.fn(), getTourReviews: vi.fn(), getTours: vi.fn() },
}));

import { GuestService } from "@/services/guest.service";
import { PublicService } from "@/services/public.service";
import BookingDetailPage from "./BookingDetailPage";
import TourDetailPage from "./TourDetailPage";
import ToursPage from "./ToursPage";

const booking = {
  id: 7,
  booking_status: "CONFIRMED",
  payment_status: "FULLY_PAID",
  num_people: 2,
  total_price: 2000000,
  created_at: "2026-05-01T00:00:00",
  tour: { id: 1, name: "Tour Đà Lạt" },
  departure: { id: 9, start_date: "2026-06-01T00:00:00" },
  can_review: true,
  review: null as { rating: number; comment: string } | null,
};
const tour = {
  id: 1,
  name: "Tour Đà Lạt",
  description: "x",
  price: 1000000,
  total_days: 3,
  destination: "Đà Lạt",
  itineraries: [],
  departures: [],
  rating_average: 4.3,
  review_count: 6,
};
const review = (id: number, comment: string) => ({
  id,
  rating: 4,
  comment,
  guest_name: "An N.",
  created_at: "2026-12-01T20:00:00",
});

const openBooking = () =>
  renderWithProviders(
    <Routes>
      <Route path="/bookings/:id" element={<BookingDetailPage />} />
    </Routes>,
    { route: "/bookings/7" },
  );

describe("writing a review", () => {
  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(GuestService.getBookingDetail).mockResolvedValue({ booking });
  });

  it("needs a star rating, then sends it and shows it on the booking", async () => {
    vi.mocked(GuestService.saveReview).mockResolvedValue({});
    const user = userEvent.setup();
    openBooking();

    await user.click(await screen.findByRole("button", { name: "Viết đánh giá" }));
    expect(screen.getByRole("button", { name: "Gửi đánh giá" })).toBeDisabled();
    await user.click(screen.getByRole("radio", { name: "4 sao" }));
    await user.type(screen.getByLabelText(/nhận xét/i), "Rất vui");

    vi.mocked(GuestService.getBookingDetail).mockResolvedValue({
      booking: { ...booking, review: { rating: 4, comment: "Rất vui" } },
    });
    await user.click(screen.getByRole("button", { name: "Gửi đánh giá" }));

    expect(await screen.findByText("Cảm ơn bạn đã đánh giá")).toBeInTheDocument();
    expect(GuestService.saveReview).toHaveBeenCalledWith(7, 4, "Rất vui");
    expect(await screen.findByRole("img", { name: "4 trên 5 sao" })).toBeInTheDocument();
  });

  it("starts from the saved review when editing", async () => {
    vi.mocked(GuestService.getBookingDetail).mockResolvedValue({
      booking: { ...booking, review: { rating: 2, comment: "Hơi mệt" } },
    });
    const user = userEvent.setup();
    openBooking();

    await user.click(await screen.findByRole("button", { name: "Sửa đánh giá" }));
    expect(screen.getByRole("radio", { name: "2 sao" })).toBeChecked();
    expect(screen.getByLabelText(/nhận xét/i)).toHaveValue("Hơi mệt");
  });

  it("keeps what the guest wrote when saving fails", async () => {
    vi.mocked(GuestService.saveReview).mockRejectedValue(new Error("x"));
    const user = userEvent.setup();
    openBooking();

    await user.click(await screen.findByRole("button", { name: "Viết đánh giá" }));
    await user.click(screen.getByRole("radio", { name: "5 sao" }));
    await user.type(screen.getByLabelText(/nhận xét/i), "Tuyệt");
    await user.click(screen.getByRole("button", { name: "Gửi đánh giá" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/không gửi được/i);
    expect(screen.getByLabelText(/nhận xét/i)).toHaveValue("Tuyệt");
  });

  it("shows the company's reply and says when the review was taken down", async () => {
    vi.mocked(GuestService.getBookingDetail).mockResolvedValue({
      booking: {
        ...booking,
        review: {
          rating: 2,
          comment: "Hơi mệt",
          is_hidden: true,
          reply: { content: "Xin lỗi bạn", created_at: "2026-12-02T20:00:00" },
        },
      },
    });
    openBooking();

    expect(await screen.findByText("Xin lỗi bạn")).toBeInTheDocument();
    expect(screen.getByText(/quản trị viên đã ẩn đánh giá này/i)).toBeInTheDocument();
  });

  it("is not offered before the trip is over", async () => {
    vi.mocked(GuestService.getBookingDetail).mockResolvedValue({
      booking: { ...booking, can_review: false },
    });
    openBooking();
    await screen.findByText("Tour Đà Lạt");
    expect(screen.queryByText(/đánh giá/i)).not.toBeInTheDocument();
  });
});

describe("reading reviews", () => {
  beforeEach(() => vi.resetAllMocks());

  it("shows the rating and loads more reviews on request", async () => {
    vi.mocked(PublicService.getTourDetail).mockResolvedValue({ tour });
    vi.mocked(PublicService.getTourReviews).mockImplementation(async (_id, page = 1) => ({
      reviews: [
        {
          ...review(page, `Nhận xét trang ${page}`),
          reply: { content: `Trả lời trang ${page}`, created_at: "2026-12-02T20:00:00" },
        },
      ],
      pagination: { page, total_pages: 2 },
    }));
    const user = userEvent.setup();
    renderWithProviders(<TourDetailPage />);

    expect(await screen.findByText("(6 đánh giá)")).toBeInTheDocument();
    expect(screen.getByText("4,3")).toBeInTheDocument();
    expect(await screen.findByText("Nhận xét trang 1")).toBeInTheDocument();
    expect(screen.getByText("Trả lời trang 1")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /xem thêm đánh giá/i }));
    expect(await screen.findByText("Nhận xét trang 2")).toBeInTheDocument();
    expect(screen.getByText("Nhận xét trang 1")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /xem thêm/i })).not.toBeInTheDocument();
  });

  it("rates only the tours that have reviews in the list", async () => {
    vi.mocked(PublicService.getTours).mockResolvedValue({
      tours: [tour, { ...tour, id: 2, name: "Tour Mới", rating_average: null, review_count: 0 }],
    });
    renderWithProviders(<ToursPage />);

    const rated = (await screen.findByText("Tour Đà Lạt")).closest("article")!;
    const unrated = screen.getByText("Tour Mới").closest("article")!;
    expect(within(rated).getByText("(6 đánh giá)")).toBeInTheDocument();
    expect(within(unrated).queryByText(/đánh giá/i)).not.toBeInTheDocument();
  });
});
