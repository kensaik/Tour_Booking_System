import { create } from "zustand";
import { persist } from "zustand/middleware";
import { AuthService } from "../services/auth.service";
import { queryClient } from "../lib/queryClient";

interface CompanyProfile {
  company_name?: string;
  description?: string;
  phone?: string;
  address?: string;
  is_approved?: boolean;
}

export interface User {
  id: number;
  email: string;
  full_name: string;
  role: string;
  is_active: boolean;
  company_profile?: CompanyProfile;
  guest_profile?: Record<string, unknown>;
}

interface AuthState {
  user: User | null;
  token: string | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  error: string | null;

  login: (token: string, user: User) => void;
  logout: () => void;
  fetchUser: () => Promise<void>;
}

export const useAuthStore = create<AuthState>()(
  persist(
    (set, get) => ({
      user: null,
      token: null,
      isAuthenticated: false,
      isLoading: false,
      error: null,

      login: (token, user) => {
        localStorage.setItem("access_token", token);
        set({ user, token, isAuthenticated: true, error: null });
      },

      logout: () => {
        localStorage.removeItem("access_token");
        queryClient.clear();
        set({ user: null, token: null, isAuthenticated: false });
      },

      fetchUser: async () => {
        const { token } = get();
        if (!token) return;

        set({ isLoading: true, error: null });
        try {
          const data = await AuthService.getMe();
          set({ user: data.user, isAuthenticated: true, isLoading: false });
        } catch (error: unknown) {
          localStorage.removeItem("access_token");
          queryClient.clear();
          const axiosErr = error as { response?: { data?: { message?: string } } };
          set({
            user: null,
            token: null,
            isAuthenticated: false,
            isLoading: false,
            error: axiosErr.response?.data?.message || "Failed to fetch user",
          });
        }
      },
    }),
    {
      name: "auth-storage",
      partialize: (state) => ({ token: state.token }),
    },
  ),
);
