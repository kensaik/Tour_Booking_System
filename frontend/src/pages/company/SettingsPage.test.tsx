import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithProviders } from "@/test/render-with-providers";
import { useAuthStore } from "@/stores/authStore";

vi.mock("@/components/company/CompanyLayout", () => ({
  default: ({ children }: { children: React.ReactNode }) => <div>{children}</div>,
}));
vi.mock("@/services/company.service", () => ({
  CompanyService: { updateProfile: vi.fn() },
}));
vi.mock("@/services/auth.service", () => ({
  AuthService: { changePassword: vi.fn(), getMe: vi.fn() },
}));

import { CompanyService } from "@/services/company.service";
import { AuthService } from "@/services/auth.service";
import SettingsPage from "./SettingsPage";

const mockUser = {
  id: 1,
  email: "company@example.com",
  full_name: "Tour Company ABC",
  role: "company",
  is_active: true,
  company_profile: { description: "Leading tour operator", is_approved: true },
};
const signedIn = { user: mockUser, token: "t", isAuthenticated: true };
const apiError = (message: string) => ({ response: { status: 400, data: { message } } });

describe("CompanySettingsPage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("pre-fills the company data and locks the login email", () => {
    renderWithProviders(<SettingsPage />, { authState: signedIn });

    expect(screen.getByDisplayValue("Tour Company ABC")).toBeEnabled();
    expect(screen.getByDisplayValue("Leading tour operator")).toBeEnabled();
    expect(screen.getByDisplayValue("company@example.com")).toBeDisabled();
  });

  it("waits for the profile after a reload instead of showing an empty form", () => {
    renderWithProviders(<SettingsPage />, { authState: { ...signedIn, user: null } });
    expect(screen.queryByRole("button", { name: /lưu thay đổi/i })).not.toBeInTheDocument();

    act(() => useAuthStore.setState({ user: mockUser }));
    expect(screen.getByDisplayValue("Tour Company ABC")).toBeInTheDocument();
  });

  it("saves the edited profile and refreshes the signed-in user", async () => {
    vi.mocked(CompanyService.updateProfile).mockResolvedValue({});
    vi.mocked(AuthService.getMe).mockResolvedValue({
      user: { ...mockUser, full_name: "Tên mới" },
    });
    const user = userEvent.setup();
    renderWithProviders(<SettingsPage />, { authState: signedIn });

    const name = screen.getByDisplayValue("Tour Company ABC");
    await user.clear(name);
    await user.type(name, "Tên mới");
    await user.click(screen.getByRole("button", { name: /lưu thay đổi/i }));

    expect(await screen.findByText(/đã lưu thông tin công ty/i)).toBeInTheDocument();
    expect(CompanyService.updateProfile).toHaveBeenCalledWith({
      company_name: "Tên mới",
      description: "Leading tour operator",
    });
    await waitFor(() => expect(useAuthStore.getState().user?.full_name).toBe("Tên mới"));
  });

  it("reports a failed save instead of claiming success", async () => {
    vi.mocked(CompanyService.updateProfile).mockRejectedValue(apiError("Tên công ty quá dài"));
    const user = userEvent.setup();
    renderWithProviders(<SettingsPage />, { authState: signedIn });

    await user.click(screen.getByRole("button", { name: /lưu thay đổi/i }));

    expect(await screen.findByText("Tên công ty quá dài")).toBeInTheDocument();
    expect(screen.queryByText(/đã lưu thông tin/i)).not.toBeInTheDocument();
  });

  describe("change password", () => {
    const fill = async (current: string, next: string, confirm: string) => {
      const user = userEvent.setup();
      await user.click(screen.getByRole("button", { name: /đổi mật khẩu/i }));
      await user.type(screen.getByLabelText("Mật khẩu hiện tại"), current);
      await user.type(screen.getByLabelText("Mật khẩu mới"), next);
      await user.type(screen.getByLabelText("Nhập lại mật khẩu mới"), confirm);
      await user.click(screen.getByRole("button", { name: /lưu mật khẩu mới/i }));
    };

    it("changes the password and closes the dialog", async () => {
      vi.mocked(AuthService.changePassword).mockResolvedValue({});
      renderWithProviders(<SettingsPage />, { authState: signedIn });
      await fill("OldPass1", "NewPass22", "NewPass22");

      expect(await screen.findByText("Đã đổi mật khẩu")).toBeInTheDocument();
      expect(AuthService.changePassword).toHaveBeenCalledWith("OldPass1", "NewPass22");
      expect(screen.queryByLabelText("Mật khẩu hiện tại")).not.toBeInTheDocument();
    });

    it("does not send a mismatched confirmation", async () => {
      renderWithProviders(<SettingsPage />, { authState: signedIn });
      await fill("OldPass1", "NewPass22", "NewPass23");

      expect(screen.getByRole("alert")).toHaveTextContent(/không khớp/i);
      expect(AuthService.changePassword).not.toHaveBeenCalled();
    });

    it("shows the server's reason when the change is refused", async () => {
      vi.mocked(AuthService.changePassword).mockRejectedValue(
        apiError("Mật khẩu hiện tại không đúng"),
      );
      renderWithProviders(<SettingsPage />, { authState: signedIn });
      await fill("wrong", "NewPass22", "NewPass22");

      expect(await screen.findByRole("alert")).toHaveTextContent(/hiện tại không đúng/i);
    });
  });
});
