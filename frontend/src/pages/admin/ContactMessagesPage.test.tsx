import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render-with-providers";

vi.mock("@/services/admin.service", () => ({
  AdminService: { getContactMessages: vi.fn(), setContactMessageHandled: vi.fn() },
}));

import { AdminService } from "@/services/admin.service";
import ContactMessagesPage from "./ContactMessagesPage";

const message = {
  id: 5,
  name: "Lan",
  email: "lan@example.com",
  message: "Còn chỗ không?",
  is_handled: false,
  created_at: "2026-12-24T08:00:00",
};

describe("ContactMessagesPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("shows messages and marks one as answered", async () => {
    vi.mocked(AdminService.getContactMessages)
      .mockResolvedValueOnce({ messages: [message] })
      .mockResolvedValue({ messages: [{ ...message, is_handled: true }] });
    vi.mocked(AdminService.setContactMessageHandled).mockResolvedValue({});
    const user = userEvent.setup();
    renderWithProviders(<ContactMessagesPage />);

    expect(await screen.findByText("Còn chỗ không?")).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "lan@example.com" })).toHaveAttribute(
      "href",
      "mailto:lan@example.com",
    );
    await user.click(screen.getByRole("button", { name: /đánh dấu đã trả lời/i }));

    expect(await screen.findByText("Đã trả lời")).toBeInTheDocument();
    expect(AdminService.setContactMessageHandled).toHaveBeenCalledWith(5, true);
  });

  it("shows an empty state and an error state", async () => {
    vi.mocked(AdminService.getContactMessages).mockResolvedValueOnce({ messages: [] });
    const { unmount } = renderWithProviders(<ContactMessagesPage />);
    expect(await screen.findByText(/chưa có tin nhắn nào/i)).toBeInTheDocument();
    unmount();

    vi.mocked(AdminService.getContactMessages).mockRejectedValueOnce(new Error("x"));
    renderWithProviders(<ContactMessagesPage />);
    expect(await screen.findByText(/không tải được tin nhắn/i)).toBeInTheDocument();
  });
});
