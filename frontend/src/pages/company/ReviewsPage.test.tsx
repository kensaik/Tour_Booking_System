import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render-with-providers";

vi.mock("@/components/company/CompanyLayout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/services/company.service", () => ({
  CompanyService: { getReviews: vi.fn(), replyToReview: vi.fn() },
}));

import { CompanyService } from "@/services/company.service";
import ReviewsPage from "./ReviewsPage";

const review = {
  id: 3,
  booking_id: 7,
  rating: 2,
  comment: "Xe hơi chật",
  guest_name: "An N.",
  created_at: "2026-12-01T20:00:00",
  is_hidden: false,
  reply: null as { content: string; created_at: string } | null,
  tour: { id: 1, name: "Tour Đà Lạt", company_name: "ABC Travel" },
};
const page = (...reviews: unknown[]) => ({ reviews, pagination: { page: 1, total_pages: 1 } });
const reply = { content: "Xin lỗi bạn", created_at: "2026-12-02T20:00:00" };

describe("CompanyReviewsPage", () => {
  beforeEach(() => vi.resetAllMocks());

  it("sends a reply and shows it under the review", async () => {
    vi.mocked(CompanyService.getReviews)
      .mockResolvedValueOnce(page(review))
      .mockResolvedValue(page({ ...review, reply }));
    vi.mocked(CompanyService.replyToReview).mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<ReviewsPage />);

    expect(await screen.findByText("Xe hơi chật")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Trả lời" }));
    expect(screen.getByRole("button", { name: "Gửi câu trả lời" })).toBeDisabled();
    await user.type(screen.getByLabelText(/câu trả lời/i), "Xin lỗi bạn");
    await user.click(screen.getByRole("button", { name: "Gửi câu trả lời" }));

    expect(await screen.findByRole("button", { name: "Sửa câu trả lời" })).toBeInTheDocument();
    expect(screen.getByText("Xin lỗi bạn")).toBeInTheDocument();
    expect(CompanyService.replyToReview).toHaveBeenCalledWith(3, "Xin lỗi bạn");
  });

  it("edits from the saved reply and keeps the text when sending fails", async () => {
    vi.mocked(CompanyService.getReviews).mockResolvedValue(page({ ...review, reply }));
    vi.mocked(CompanyService.replyToReview).mockRejectedValue(new Error("x"));
    const user = userEvent.setup();
    renderWithProviders(<ReviewsPage />);

    await user.click(await screen.findByRole("button", { name: "Sửa câu trả lời" }));
    await user.type(screen.getByLabelText(/câu trả lời/i), " nhé");
    await user.click(screen.getByRole("button", { name: "Gửi câu trả lời" }));

    expect(await screen.findByRole("alert")).toHaveTextContent(/không gửi được/i);
    expect(screen.getByLabelText(/câu trả lời/i)).toHaveValue("Xin lỗi bạn nhé");
  });

  it("shows an empty state and an error state", async () => {
    vi.mocked(CompanyService.getReviews).mockResolvedValueOnce(page());
    const { unmount } = renderWithProviders(<ReviewsPage />);
    expect(await screen.findByText(/chưa có đánh giá nào/i)).toBeInTheDocument();
    unmount();

    vi.mocked(CompanyService.getReviews).mockRejectedValueOnce(new Error("x"));
    renderWithProviders(<ReviewsPage />);
    expect(await screen.findByText(/không tải được đánh giá/i)).toBeInTheDocument();
  });
});
