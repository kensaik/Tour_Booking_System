import { describe, it, expect, vi, beforeEach } from "vitest";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render-with-providers";

vi.mock("@/services/public.service", () => ({
  PublicService: {
    getTours: vi.fn().mockResolvedValue({ tours: [] }),
    getDestinations: vi.fn().mockResolvedValue({ destinations: [] }),
  },
}));
vi.mock("@/services/guest.service", () => ({
  GuestService: { getMyBookings: vi.fn().mockResolvedValue({ bookings: [] }) },
}));

import App from "./App";

const signedOut = { user: null, token: null, isAuthenticated: false };

describe("App routes", () => {
  beforeEach(() => {
    window.scrollTo = vi.fn();
  });

  it.each(["/forgot-password", "/khong-co-trang-nay", "/admin/khong-co", "/company/khong-co"])(
    "shows the not-found page for %s",
    (route) => {
      renderWithProviders(<App />, { route, authState: signedOut });
      expect(screen.getByText(/không tìm thấy trang/i)).toBeInTheDocument();
    },
  );

  it("has a real page behind every footer link", async () => {
    const user = userEvent.setup();
    renderWithProviders(<App />, { authState: signedOut });

    const footerLinks = () => within(screen.getByRole("contentinfo")).getAllByRole("link");
    const count = footerLinks().length;
    expect(count).toBeGreaterThan(0);

    for (let i = 0; i < count; i++) {
      const link = footerLinks()[i];
      expect(link.getAttribute("href")).toMatch(/^\/[a-z]/);
      await user.click(link);
      expect(screen.queryByText(/không tìm thấy trang/i)).not.toBeInTheDocument();
    }
  });

  it("links the registration checkbox to the terms and privacy pages", () => {
    renderWithProviders(<App />, { route: "/register", authState: signedOut });
    expect(screen.getByRole("link", { name: /điều khoản/i })).toHaveAttribute("href", "/terms");
    expect(screen.getByRole("link", { name: /bảo mật/i })).toHaveAttribute("href", "/privacy");
  });
});
