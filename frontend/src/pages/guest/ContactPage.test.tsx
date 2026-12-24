import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render-with-providers";

vi.mock("@/services/public.service", () => ({
  PublicService: { sendContactMessage: vi.fn() },
}));

import { PublicService } from "@/services/public.service";
import ContactPage from "./ContactPage";

const signedOut = { user: null, token: null, isAuthenticated: false };

const fillAndSend = async () => {
  const user = userEvent.setup();
  await user.type(screen.getByLabelText(/họ tên/i), "Lan");
  await user.type(screen.getByLabelText(/email/i), "lan@example.com");
  await user.type(screen.getByLabelText(/nội dung/i), "Còn chỗ không?");
  await user.click(screen.getByRole("button", { name: /gửi tin nhắn/i }));
};

describe("ContactPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("sends the message and confirms it", async () => {
    vi.mocked(PublicService.sendContactMessage).mockResolvedValue({});
    renderWithProviders(<ContactPage />, { authState: signedOut });
    await fillAndSend();

    expect(await screen.findByText(/đã gửi tin nhắn/i)).toBeInTheDocument();
    expect(PublicService.sendContactMessage).toHaveBeenCalledWith({
      name: "Lan",
      email: "lan@example.com",
      message: "Còn chỗ không?",
    });
  });

  it("keeps the text and shows an error when sending fails", async () => {
    vi.mocked(PublicService.sendContactMessage).mockRejectedValue({ response: { status: 429 } });
    renderWithProviders(<ContactPage />, { authState: signedOut });
    await fillAndSend();

    expect(await screen.findByRole("alert")).toHaveTextContent(/chờ một phút/i);
    expect(screen.getByLabelText(/nội dung/i)).toHaveValue("Còn chỗ không?");
  });

  it("fills in the signed-in user's name and email", () => {
    renderWithProviders(<ContactPage />, {
      authState: {
        user: { id: 1, email: "a@b.vn", full_name: "An", role: "guest", is_active: true },
        isAuthenticated: true,
      },
    });
    expect(screen.getByLabelText(/họ tên/i)).toHaveValue("An");
    expect(screen.getByLabelText(/email/i)).toHaveValue("a@b.vn");
  });
});
