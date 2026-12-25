import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render-with-providers";

vi.mock("@/services/admin.service", () => ({
  AdminService: { getReviews: vi.fn(), setReviewHidden: vi.fn() },
}));

import { AdminService } from "@/services/admin.service";
import ReviewsPage from "./ReviewsPage";

const review = {
  id: 3,
  booking_id: 7,
  rating: 1,
  comment: "Mua hàng tại đây",
  guest_name: "An N.",
  created_at: "2026-12-01T20:00:00",
  is_hidden: false,
  reply: null,
  tour: { id: 1, name: "Tour Đà Lạt", company_name: "ABC Travel" },
};
const page = (...reviews: unknown[]) => ({ reviews, pagination: { page: 1, total_pages: 1 } });

describe("AdminReviewsPage", () => {
  beforeEach(() => vi.resetAllMocks());

  it("hides a review, then shows it again", async () => {
    vi.mocked(AdminService.getReviews)
      .mockResolvedValueOnce(page(review))
      .mockResolvedValueOnce(page({ ...review, is_hidden: true }))
      .mockResolvedValue(page(review));
    vi.mocked(AdminService.setReviewHidden).mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<ReviewsPage />);

    await user.click(await screen.findByRole("button", { name: "Ẩn đánh giá" }));
    await user.click(await screen.findByRole("button", { name: "Hiện lại" }));
    expect(await screen.findByRole("button", { name: "Ẩn đánh giá" })).toBeInTheDocument();
    expect(vi.mocked(AdminService.setReviewHidden).mock.calls).toEqual([
      [3, true],
      [3, false],
    ]);
  });

  it("filters by hidden or shown", async () => {
    vi.mocked(AdminService.getReviews).mockResolvedValue(page());
    const user = userEvent.setup();
    renderWithProviders(<ReviewsPage />);

    expect(await screen.findByText(/không có đánh giá nào/i)).toBeInTheDocument();
    expect(AdminService.getReviews).toHaveBeenLastCalledWith(1, undefined);
    await user.selectOptions(screen.getByLabelText("Lọc đánh giá"), "Đã ẩn");
    expect(AdminService.getReviews).toHaveBeenLastCalledWith(1, true);
    await user.selectOptions(screen.getByLabelText("Lọc đánh giá"), "Đang hiện");
    expect(AdminService.getReviews).toHaveBeenLastCalledWith(1, false);
  });

  it("says so when hiding fails", async () => {
    vi.mocked(AdminService.getReviews).mockResolvedValue(page(review));
    vi.mocked(AdminService.setReviewHidden).mockRejectedValue(new Error("x"));
    const user = userEvent.setup();
    renderWithProviders(<ReviewsPage />);

    await user.click(await screen.findByRole("button", { name: "Ẩn đánh giá" }));
    expect(await screen.findByText(/không cập nhật được đánh giá/i)).toBeInTheDocument();
  });
});
