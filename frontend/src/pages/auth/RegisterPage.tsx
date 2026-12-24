import { useState } from "react";
import { Link } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  User,
  Phone,
  ArrowLeft,
  CheckCircle,
  Building2,
} from "lucide-react";
import { AuthService } from "@/services/auth.service";

export default function RegisterPage() {
  const [formData, setFormData] = useState({
    fullName: "",
    email: "",
    phone: "",
    password: "",
    confirmPassword: "",
    companyName: "",
    role: "GUEST" as "GUEST" | "COMPANY",
  });
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const handleChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setFormData((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;

    setErrorMsg("");

    if (formData.password !== formData.confirmPassword) {
      setErrorMsg("Mật khẩu xác nhận không khớp");
      return;
    }

    if (!acceptTerms) {
      setErrorMsg("Vui lòng chấp nhận điều khoản sử dụng");
      return;
    }

    setIsLoading(true);

    try {
      await AuthService.register({
        email: formData.email,
        password: formData.password,
        full_name: formData.fullName,
        phone_number: formData.phone,
        role: formData.role,
        company_name: formData.role === "COMPANY" ? formData.companyName : undefined,
      });
      setIsSuccess(true);
    } catch (error) {
      const apiError = error as { response?: { data?: { message?: string } } };
      setErrorMsg(apiError.response?.data?.message || "Đăng ký thất bại. Vui lòng thử lại sau.");
    } finally {
      setIsLoading(false);
    }
  };

  const passwordRequirements = [
    { met: formData.password.length >= 8, text: "Ít nhất 8 ký tự" },
    { met: /[A-Z]/.test(formData.password), text: "Ít nhất 1 chữ hoa" },
    { met: /[0-9]/.test(formData.password), text: "Ít nhất 1 số" },
    {
      met: formData.password === formData.confirmPassword && formData.password.length > 0,
      text: "Mật khẩu khớp",
    },
  ];

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4 py-8">
      <div className="fixed inset-0 z-0">
        <img
          src="https://images.unsplash.com/photo-1507525428034-b723cf961d3e?w=1920&h=1080&fit=crop"
          alt=""
          className="w-full h-full object-cover brightness-[0.3]"
        />
      </div>

      <div className="relative z-10 w-full max-w-lg min-w-[320px] sm:min-w-[480px]">
        <Link
          to="/"
          className="inline-flex items-center gap-2 text-white/80 hover:text-white mb-6 transition-colors"
        >
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-medium">Quay lại trang chủ</span>
        </Link>

        <div className="bg-surface/95 backdrop-blur-md rounded-2xl shadow-2xl p-8 border border-outline-variant">
          {isSuccess ? (
            <div className="text-center py-4">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6 text-green-600 animate-bounce">
                <CheckCircle className="w-10 h-10" />
              </div>
              <h2 className="text-2xl font-bold text-on-surface mb-2">Đăng ký thành công!</h2>
              <p className="text-on-surface-variant mb-8">
                {formData.role === "COMPANY"
                  ? "Tài khoản đối tác của bạn đã được gửi đi. Vui lòng đợi quản trị viên phê duyệt trước khi bắt đầu kinh doanh."
                  : "Chào mừng bạn đến với TourGo. Tài khoản của bạn đã được khởi tạo thành công."}
              </p>
              <Link
                to="/login"
                className="block w-full bg-primary hover:bg-primary/90 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200"
              >
                Đăng nhập ngay
              </Link>
            </div>
          ) : (
            <>
              <div className="text-center mb-8">
                <span className="text-3xl font-bold text-primary">TourGo</span>
                <h1 className="text-2xl font-bold text-on-surface mt-4">Tạo tài khoản</h1>
                <p className="text-on-surface-variant mt-2">
                  Tham gia cùng chúng tôi để khám phá Việt Nam
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-5">
                {errorMsg && (
                  <div className="bg-error-container text-on-error-container p-3 rounded-lg text-sm">
                    {errorMsg}
                  </div>
                )}

                <div className="flex p-1 bg-surface-container rounded-xl mb-6">
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: "GUEST" })}
                    className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                      formData.role === "GUEST"
                        ? "bg-surface shadow-sm text-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    Du khách
                  </button>
                  <button
                    type="button"
                    onClick={() => setFormData({ ...formData, role: "COMPANY" })}
                    className={`flex-1 py-2 text-sm font-medium rounded-lg transition-all ${
                      formData.role === "COMPANY"
                        ? "bg-surface shadow-sm text-primary"
                        : "text-on-surface-variant hover:text-on-surface"
                    }`}
                  >
                    Đối tác
                  </button>
                </div>

                {formData.role === "COMPANY" && (
                  <div className="animate-in fade-in slide-in-from-top-2">
                    <label
                      htmlFor="companyName"
                      className="block text-sm font-medium text-on-surface mb-2"
                    >
                      Tên công ty / Đơn vị lữ hành
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-5 h-5" />
                      <input
                        id="companyName"
                        name="companyName"
                        type="text"
                        value={formData.companyName}
                        onChange={handleChange}
                        required
                        placeholder="Công ty Du lịch TourGo"
                        className="w-full pl-11 pr-4 py-3 rounded-lg border border-outline-variant bg-white focus:ring-2 focus:ring-primary focus:border-primary text-base"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="fullName"
                    className="block text-sm font-medium text-on-surface mb-2"
                  >
                    Họ và tên
                  </label>
                  <div className="relative">
                    <User className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-5 h-5" />
                    <input
                      id="fullName"
                      name="fullName"
                      type="text"
                      value={formData.fullName}
                      onChange={handleChange}
                      required
                      placeholder="Nguyễn Văn A"
                      className="w-full pl-11 pr-4 py-3 rounded-lg border border-outline-variant bg-white focus:ring-2 focus:ring-primary focus:border-primary text-base"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="email" className="block text-sm font-medium text-on-surface mb-2">
                    Email
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-5 h-5" />
                    <input
                      id="email"
                      name="email"
                      type="email"
                      value={formData.email}
                      onChange={handleChange}
                      required
                      placeholder="your.email@example.com"
                      className="w-full pl-11 pr-4 py-3 rounded-lg border border-outline-variant bg-white focus:ring-2 focus:ring-primary focus:border-primary text-base"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm font-medium text-on-surface mb-2">
                    Số điện thoại
                  </label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-5 h-5" />
                    <input
                      id="phone"
                      name="phone"
                      type="tel"
                      value={formData.phone}
                      onChange={handleChange}
                      required
                      placeholder="0912 345 678"
                      className="w-full pl-11 pr-4 py-3 rounded-lg border border-outline-variant bg-white focus:ring-2 focus:ring-primary focus:border-primary text-base"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="password"
                    className="block text-sm font-medium text-on-surface mb-2"
                  >
                    Mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-5 h-5" />
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      value={formData.password}
                      onChange={handleChange}
                      required
                      placeholder="Tạo mật khẩu"
                      className="w-full pl-11 pr-12 py-3 rounded-lg border border-outline-variant bg-white focus:ring-2 focus:ring-primary focus:border-primary text-base"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
                    >
                      {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
                    </button>
                  </div>

                  <div className="mt-3 space-y-1">
                    {passwordRequirements.map((req, index) => (
                      <div
                        key={index}
                        className={`flex items-center gap-2 text-xs ${req.met ? "text-green-600" : "text-on-surface-variant"}`}
                      >
                        <CheckCircle className={`w-3 h-3 ${req.met ? "fill-green-600" : ""}`} />
                        <span>{req.text}</span>
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="confirmPassword"
                    className="block text-sm font-medium text-on-surface mb-2"
                  >
                    Xác nhận mật khẩu
                  </label>
                  <div className="relative">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-on-surface-variant w-5 h-5" />
                    <input
                      id="confirmPassword"
                      name="confirmPassword"
                      type={showConfirmPassword ? "text" : "password"}
                      value={formData.confirmPassword}
                      onChange={handleChange}
                      required
                      placeholder="Nhập lại mật khẩu"
                      className="w-full pl-11 pr-12 py-3 rounded-lg border border-outline-variant bg-white focus:ring-2 focus:ring-primary focus:border-primary text-base"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface transition-colors"
                    >
                      {showConfirmPassword ? (
                        <EyeOff className="w-5 h-5" />
                      ) : (
                        <Eye className="w-5 h-5" />
                      )}
                    </button>
                  </div>
                </div>

                <label className="flex items-start gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={acceptTerms}
                    onChange={(e) => setAcceptTerms(e.target.checked)}
                    className="mt-1 w-4 h-4 rounded border-outline-variant text-primary focus:ring-primary"
                  />
                  <span className="text-sm text-on-surface-variant">
                    Tôi đồng ý với{" "}
                    <Link
                      to="/terms"
                      target="_blank"
                      className="text-primary hover:text-primary/80"
                    >
                      Điều khoản sử dụng
                    </Link>{" "}
                    và{" "}
                    <Link
                      to="/privacy"
                      target="_blank"
                      className="text-primary hover:text-primary/80"
                    >
                      Chính sách bảo mật
                    </Link>
                  </span>
                </label>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full bg-primary hover:bg-primary/90 disabled:bg-primary/50 text-white font-semibold py-3 px-6 rounded-lg transition-all duration-200 flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                        <circle
                          className="opacity-25"
                          cx="12"
                          cy="12"
                          r="10"
                          stroke="currentColor"
                          strokeWidth="4"
                          fill="none"
                        />
                        <path
                          className="opacity-75"
                          fill="currentColor"
                          d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                        />
                      </svg>
                      <span>Đang xử lý...</span>
                    </>
                  ) : (
                    "Đăng ký"
                  )}
                </button>
              </form>

              <p className="text-center mt-6 text-on-surface-variant">
                Đã có tài khoản?{" "}
                <Link
                  to="/login"
                  className="text-primary font-medium hover:text-primary/80 transition-colors"
                >
                  Đăng nhập ngay
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
