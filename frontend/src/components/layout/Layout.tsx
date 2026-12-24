import { Outlet, Link, useLocation } from "react-router-dom";
import { Menu, X, User as UserIcon, LogOut, ChevronDown } from "lucide-react";
import { useState } from "react";
import { useAuthStore } from "@/stores/authStore";

const NAV_LINKS = [
  { path: "/", label: "Trang chủ" },
  { path: "/tours", label: "Tour" },
  { path: "/contact", label: "Liên hệ" },
];

export default function Layout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [userMenuOpen, setUserMenuOpen] = useState(false);
  const location = useLocation();
  const { user, isAuthenticated, logout } = useAuthStore();

  const isActive = (path: string) => location.pathname === path;

  const handleLogout = () => {
    logout();
    setUserMenuOpen(false);
  };

  return (
    <div className="min-h-screen bg-background">
      <header className="print:hidden fixed top-0 w-full z-50 bg-surface shadow-sm">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-4 flex justify-between items-center">
          <Link to="/" className="flex items-center gap-2">
            <span className="text-xl font-semibold text-primary">TourGo</span>
          </Link>

          <nav className="hidden md:flex items-center gap-10">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`font-body-md text-base transition-all duration-200 ${
                  isActive(link.path)
                    ? "text-primary font-bold border-b-2 border-primary"
                    : "text-on-surface-variant hover:text-primary border-transparent"
                }`}
              >
                {link.label}
              </Link>
            ))}
          </nav>

          <div className="flex items-center gap-4">
            {isAuthenticated && user ? (
              <div className="relative">
                <button
                  onClick={() => setUserMenuOpen(!userMenuOpen)}
                  className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-surface-container transition-colors"
                >
                  <div className="w-8 h-8 rounded-full bg-primary/10 text-primary flex items-center justify-center font-bold">
                    {(user.full_name || "U").charAt(0)}
                  </div>
                  <span className="hidden sm:inline text-sm font-medium text-on-surface">
                    {user.full_name}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 text-on-surface-variant transition-transform ${userMenuOpen ? "rotate-180" : ""}`}
                  />
                </button>

                {userMenuOpen && (
                  <div className="absolute right-0 mt-2 w-48 bg-surface border border-outline-variant rounded-xl shadow-lg py-2 z-[60]">
                    <div className="px-4 py-2 border-b border-outline-variant mb-2">
                      <p className="text-xs text-on-surface-variant">Đăng nhập với</p>
                      <p className="text-sm font-semibold text-on-surface truncate">{user.email}</p>
                    </div>
                    {user.role.toLowerCase() === "admin" && (
                      <Link
                        to="/admin"
                        className="flex items-center gap-2 px-4 py-2 text-sm text-on-surface hover:bg-surface-container transition-colors"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <UserIcon className="w-4 h-4" />
                        Quản trị hệ thống
                      </Link>
                    )}
                    {user.role.toLowerCase() === "company" && (
                      <Link
                        to="/company"
                        className="flex items-center gap-2 px-4 py-2 text-sm text-on-surface hover:bg-surface-container transition-colors"
                        onClick={() => setUserMenuOpen(false)}
                      >
                        <UserIcon className="w-4 h-4" />
                        Quản lý Tour
                      </Link>
                    )}
                    <Link
                      to="/my-trips"
                      className="flex items-center gap-2 px-4 py-2 text-sm text-on-surface hover:bg-surface-container transition-colors"
                      onClick={() => setUserMenuOpen(false)}
                    >
                      <UserIcon className="w-4 h-4" />
                      Chuyến đi của tôi
                    </Link>
                    <button
                      onClick={handleLogout}
                      className="w-full flex items-center gap-2 px-4 py-2 text-sm text-error hover:bg-error-container transition-colors"
                    >
                      <LogOut className="w-4 h-4" />
                      Đăng xuất
                    </button>
                  </div>
                )}
              </div>
            ) : (
              <Link
                to="/login"
                className="bg-primary hover:bg-primary-container text-white font-medium text-sm px-6 py-2 rounded-lg shadow-sm transition-all duration-200"
              >
                Đăng nhập
              </Link>
            )}

            <button
              className="md:hidden p-2 text-on-surface"
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
            </button>
          </div>
        </div>

        {mobileMenuOpen && (
          <nav className="md:hidden bg-surface border-t border-outline-variant px-4 py-4 space-y-4">
            {NAV_LINKS.map((link) => (
              <Link
                key={link.path}
                to={link.path}
                className={`block font-body-md ${
                  isActive(link.path) ? "text-primary font-bold" : "text-on-surface-variant"
                }`}
                onClick={() => setMobileMenuOpen(false)}
              >
                {link.label}
              </Link>
            ))}
            {!isAuthenticated && (
              <Link
                to="/login"
                className="block bg-primary text-white text-center font-medium py-2 rounded-lg"
                onClick={() => setMobileMenuOpen(false)}
              >
                Đăng nhập
              </Link>
            )}
            {isAuthenticated && (
              <button
                onClick={handleLogout}
                className="w-full bg-error text-white text-center font-medium py-2 rounded-lg"
              >
                Đăng xuất
              </button>
            )}
          </nav>
        )}
      </header>

      <main className="pt-0">
        <Outlet />
      </main>

      <footer className="print:hidden bg-surface-container-low border-t border-outline-variant">
        <div className="w-full max-w-[1440px] mx-auto px-4 md:px-8 py-12 flex flex-col md:flex-row justify-between gap-12">
          <div className="w-full md:w-1/3">
            <span className="text-2xl font-bold text-primary mb-4 block">TourGo</span>
            <p className="text-base text-on-surface-variant">
              © {new Date().getFullYear()} TourGo. Tìm và đặt tour du lịch trong nước.
            </p>
          </div>

          <div className="w-full md:w-2/3 grid grid-cols-2 sm:grid-cols-3 gap-8">
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-on-surface uppercase tracking-wider mb-2">
                Khám phá
              </span>
              <Link
                to="/tours"
                className="text-base text-on-surface-variant hover:text-secondary transition-all duration-200"
              >
                Danh sách tour
              </Link>
              <Link
                to="/my-trips"
                className="text-base text-on-surface-variant hover:text-secondary transition-all duration-200"
              >
                Chuyến đi của tôi
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-on-surface uppercase tracking-wider mb-2">
                Chính sách
              </span>
              <Link
                to="/terms"
                className="text-base text-on-surface-variant hover:text-secondary transition-all duration-200"
              >
                Điều khoản sử dụng
              </Link>
              <Link
                to="/privacy"
                className="text-base text-on-surface-variant hover:text-secondary transition-all duration-200"
              >
                Chính sách bảo mật
              </Link>
            </div>
            <div className="flex flex-col gap-2">
              <span className="text-sm font-medium text-on-surface uppercase tracking-wider mb-2">
                Hỗ trợ
              </span>
              <Link
                to="/contact"
                className="text-base text-on-surface-variant hover:text-secondary transition-all duration-200"
              >
                Liên hệ
              </Link>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
