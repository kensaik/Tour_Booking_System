import { Link, useLocation, useNavigate } from "react-router-dom";
import { CreditCard, Building2, Truck, ShieldCheck, ArrowLeft, CheckCircle } from "lucide-react";
import { useState } from "react";
import { useQueryClient } from "@tanstack/react-query";
import { GuestService } from "@/services/guest.service";
import { formatPrice, formatDate } from "@/lib/format";
import type { CheckoutState } from "@/lib/checkout";
import Modal from "@/components/ui/Modal";
import { AlertCircle } from "lucide-react";

export default function CheckoutPage() {
  const location = useLocation();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const bookingState = location.state as CheckoutState | null;
  const bookingId = bookingState?.bookingId ?? null;
  const step = bookingId === null ? 1 : bookingState?.isPaid ? 3 : 2;

  const [paymentMethod, setPaymentMethod] = useState("vnpay");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    note: "",
  });
  const [modalConfig, setModalConfig] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
  }>({
    isOpen: false,
    title: "",
    message: "",
  });
  const [showInstructions, setShowInstructions] = useState(false);

  if (!bookingState) {
    return (
      <div className="min-h-screen pt-20 pb-16 flex items-center justify-center">
        <div className="text-center">
          <p className="mb-4">Không tìm thấy thông tin đặt tour.</p>
          <button onClick={() => navigate(-1)} className="text-primary hover:underline">
            Quay lại trang trước
          </button>
        </div>
      </div>
    );
  }

  const { tour, departure, guests, pricePerPerson } = bookingState;
  const totalAmount = bookingState.totalAmount ?? guests * pricePerPerson;

  const updateBookingState = (changes: Partial<CheckoutState>) =>
    navigate(location.pathname, { replace: true, state: { ...bookingState, ...changes } });

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleStep1 = async () => {
    const { name, email, phone, note } = formData;
    if (!name || !email || !phone) {
      setModalConfig({
        isOpen: true,
        title: "Thông báo",
        message: "Vui lòng điền đầy đủ thông tin bắt buộc (Họ tên, Email, Số điện thoại).",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await GuestService.bookDeparture(departure.id, guests, {
        name,
        email,
        phone,
        note,
      });
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      updateBookingState({ bookingId: res.booking_id, totalAmount: res.total_price });
    } catch (err) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setModalConfig({
        isOpen: true,
        title: "Lỗi đặt tour",
        message:
          apiErr.response?.data?.message || "Có lỗi xảy ra khi đặt tour. Vui lòng thử lại sau.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleStep2 = () => {
    if (!bookingId) return;
    setShowInstructions(true);
  };

  const confirmPayment = async () => {
    setIsSubmitting(true);
    try {
      await GuestService.createPayment(bookingId!, totalAmount, paymentMethod);
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["booking", String(bookingId)] });
      setShowInstructions(false);
      updateBookingState({ isPaid: true });
    } catch (err) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setModalConfig({
        isOpen: true,
        title: "Lỗi thanh toán",
        message: apiErr.response?.data?.message || "Có lỗi xảy ra khi xác nhận thanh toán.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleNext = () => {
    if (step === 1) return handleStep1();
    if (step === 2) return handleStep2();
  };

  return (
    <div className="min-h-screen pt-20 pb-16 bg-surface-container-low">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8 py-8">
        <Link
          to="/tours"
          className="inline-flex items-center gap-2 text-on-surface-variant hover:text-primary mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Quay lại
        </Link>

        <div className="flex items-center justify-center mb-8">
          {[1, 2, 3].map((s) => (
            <div key={s} className="flex items-center">
              <div
                className={`w-10 h-10 rounded-full flex items-center justify-center font-semibold transition-colors ${
                  step >= s
                    ? "bg-primary text-white"
                    : "bg-surface-container-high text-on-surface-variant"
                }`}
              >
                {step > s ? <CheckCircle className="w-5 h-5" /> : s}
              </div>
              <span
                className={`ml-2 text-sm ${step >= s ? "text-primary font-medium" : "text-on-surface-variant"}`}
              >
                {s === 1 ? "Thông tin" : s === 2 ? "Thanh toán" : "Hoàn tất"}
              </span>
              {s < 3 && <div className="w-16 h-0.5 bg-surface-container-high mx-4" />}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2">
            {step === 1 && (
              <div className="bg-surface-container-lowest rounded-xl p-6">
                <h2 className="text-xl font-bold text-on-surface mb-6">Thông tin liên hệ</h2>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Họ và tên *</label>
                    <input
                      type="text"
                      name="name"
                      value={formData.name}
                      onChange={handleInputChange}
                      className="w-full px-4 py-3 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary"
                      placeholder="Nhập họ và tên"
                    />
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium mb-2">Email *</label>
                      <input
                        type="email"
                        name="email"
                        value={formData.email}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder="email@example.com"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-medium mb-2">Số điện thoại *</label>
                      <input
                        type="tel"
                        name="phone"
                        value={formData.phone}
                        onChange={handleInputChange}
                        className="w-full px-4 py-3 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary"
                        placeholder="0xxx xxx xxx"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-sm font-medium mb-2">Ghi chú (tùy chọn)</label>
                    <textarea
                      name="note"
                      value={formData.note}
                      onChange={handleInputChange}
                      rows={3}
                      className="w-full px-4 py-3 rounded-lg border border-outline-variant focus:ring-2 focus:ring-primary focus:border-primary resize-none"
                      placeholder="Yêu cầu đặc biệt, sở thích ăn uống..."
                    />
                  </div>
                </div>
                <button
                  onClick={handleNext}
                  disabled={isSubmitting}
                  className="w-full mt-6 bg-primary hover:bg-primary-container text-white font-semibold py-3 rounded-lg transition-colors disabled:opacity-50"
                >
                  Tiếp tục
                </button>
              </div>
            )}

            {step === 2 && (
              <div className="bg-surface-container-lowest rounded-xl p-6">
                <h2 className="text-xl font-bold text-on-surface mb-6">Phương thức thanh toán</h2>
                <div className="space-y-3">
                  <label className="flex items-center gap-4 p-4 border border-outline-variant rounded-lg cursor-pointer hover:border-primary transition-colors">
                    <input
                      type="radio"
                      name="payment"
                      value="vnpay"
                      checked={paymentMethod === "vnpay"}
                      onChange={() => setPaymentMethod("vnpay")}
                      className="w-5 h-5 accent-primary"
                    />
                    <Building2 className="w-6 h-6 text-primary" />
                    <div>
                      <p className="font-medium">VNPay</p>
                      <p className="text-sm text-on-surface-variant">Thanh toán qua ví VNPay</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-4 p-4 border border-outline-variant rounded-lg cursor-pointer hover:border-primary transition-colors">
                    <input
                      type="radio"
                      name="payment"
                      value="momo"
                      checked={paymentMethod === "momo"}
                      onChange={() => setPaymentMethod("momo")}
                      className="w-5 h-5 accent-primary"
                    />
                    <Truck className="w-6 h-6 text-pink-500" />
                    <div>
                      <p className="font-medium">MoMo</p>
                      <p className="text-sm text-on-surface-variant">Thanh toán qua ví MoMo</p>
                    </div>
                  </label>
                  <label className="flex items-center gap-4 p-4 border border-outline-variant rounded-lg cursor-pointer hover:border-primary transition-colors">
                    <input
                      type="radio"
                      name="payment"
                      value="banking"
                      checked={paymentMethod === "banking"}
                      onChange={() => setPaymentMethod("banking")}
                      className="w-5 h-5 accent-primary"
                    />
                    <CreditCard className="w-6 h-6 text-secondary" />
                    <div>
                      <p className="font-medium">Chuyển khoản ngân hàng</p>
                      <p className="text-sm text-on-surface-variant">
                        Chuyển khoản trực tiếp vào tài khoản
                      </p>
                    </div>
                  </label>
                </div>
                <div className="flex gap-4 mt-6">
                  <button
                    onClick={() => navigate("/my-trips")}
                    className="flex-1 border border-outline-variant text-on-surface font-semibold py-3 rounded-lg hover:bg-surface-container-low transition-colors"
                  >
                    Thanh toán sau
                  </button>
                  <button
                    onClick={handleNext}
                    className="flex-1 bg-primary hover:bg-primary-container text-white font-semibold py-3 rounded-lg transition-colors"
                  >
                    Thanh toán
                  </button>
                </div>
              </div>
            )}

            {step === 3 && (
              <div className="bg-surface-container-lowest rounded-xl p-6 text-center">
                <div className="w-20 h-20 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-6">
                  <CheckCircle className="w-10 h-10 text-primary" />
                </div>
                <h2 className="text-2xl font-bold text-on-surface mb-2">Đặt tour thành công!</h2>
                <p className="text-on-surface-variant mb-6">
                  Cảm ơn bạn đã đặt tour. Chúng tôi đã gửi email xác nhận đến địa chỉ của bạn.
                </p>
                <div className="bg-surface-container-low p-4 rounded-lg mb-6 text-left">
                  <p className="text-sm text-on-surface-variant mb-1">Mã đặt tour:</p>
                  <p className="text-xl font-bold text-primary">
                    #TG-{new Date().getFullYear()}-{bookingId}
                  </p>
                </div>
                <Link
                  to="/my-trips"
                  className="inline-block bg-primary hover:bg-primary-container text-white font-semibold px-8 py-3 rounded-lg transition-colors"
                >
                  Xem chuyến đi của tôi
                </Link>
              </div>
            )}
          </div>

          <div className="lg:col-span-1">
            <div className="bg-surface-container-lowest rounded-xl p-6 sticky top-24">
              <h3 className="text-lg font-bold text-on-surface mb-4">Tóm tắt đơn hàng</h3>

              <div className="flex gap-4 mb-4">
                <img
                  src={tour.image}
                  alt={tour.name}
                  className="w-20 h-16 object-cover rounded-lg bg-slate-200"
                />
                <div>
                  <h4 className="font-medium text-on-surface line-clamp-1">{tour.name}</h4>
                  <p className="text-sm text-on-surface-variant">{tour.duration}</p>
                </div>
              </div>

              <div className="space-y-3 text-sm border-t border-outline-variant pt-4">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Ngày khởi hành</span>
                  <span className="font-medium">{formatDate(departure.start_date)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Số khách</span>
                  <span className="font-medium">{guests} người</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Giá/người</span>
                  <span className="font-medium">{formatPrice(pricePerPerson)}</span>
                </div>
              </div>

              <div className="border-t border-outline-variant mt-4 pt-4">
                <div className="flex justify-between text-lg font-bold">
                  <span>Tổng cộng</span>
                  <span className="text-primary">{formatPrice(totalAmount)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 mt-6 text-xs text-on-surface-variant">
                <ShieldCheck className="w-4 h-4 text-primary" />
                <span>Thanh toán an toàn, mã hóa SSL</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <Modal
        isOpen={showInstructions}
        onClose={() => setShowInstructions(false)}
        title="Hướng dẫn thanh toán"
        disableBackdropClose
      >
        <div className="space-y-6">
          <div className="text-center">
            <p className="text-sm text-on-surface-variant mb-2">Số tiền cần thanh toán</p>
            <p className="text-3xl font-bold text-primary">{formatPrice(totalAmount)}</p>
          </div>

          {paymentMethod === "banking" ? (
            <div className="bg-surface-container-low p-6 rounded-xl space-y-4">
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="text-on-surface-variant">Ngân hàng</span>
                <span className="font-bold">MB Bank (Quân Đội)</span>
              </div>
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="text-on-surface-variant">Số tài khoản</span>
                <span className="font-bold text-primary">123456789999</span>
              </div>
              <div className="flex justify-between border-b border-outline-variant pb-2">
                <span className="text-on-surface-variant">Chủ tài khoản</span>
                <span className="font-bold">CONG TY TOURGO VIETNAM</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Nội dung</span>
                <span className="font-bold text-amber-600">TG{bookingId}</span>
              </div>
              <p className="text-[10px] text-center text-on-surface-variant italic mt-2">
                * Vui lòng chuyển đúng số tiền và nội dung để hệ thống tự động xác nhận.
              </p>
            </div>
          ) : (
            <div className="text-center space-y-4">
              <div className="w-48 h-48 mx-auto bg-white p-2 border-2 border-primary rounded-xl overflow-hidden">
                <img
                  src={`https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=TOURGO_PAYMENT_${bookingId}`}
                  alt="QR Code"
                  className="w-full h-full"
                />
              </div>
              <p className="text-sm text-on-surface-variant">
                Quét mã QR bằng ứng dụng {paymentMethod.toUpperCase()} để thanh toán
              </p>
            </div>
          )}

          <div className="pt-4 space-y-3">
            <button
              onClick={confirmPayment}
              disabled={isSubmitting}
              className="w-full bg-primary text-white font-bold py-3 rounded-xl hover:bg-primary-container transition-colors shadow-lg disabled:opacity-50"
            >
              Tôi đã thanh toán thành công
            </button>
            <button
              onClick={() => setShowInstructions(false)}
              className="w-full text-on-surface-variant text-sm hover:underline"
            >
              Quay lại chọn phương thức khác
            </button>
          </div>
        </div>
      </Modal>

      <Modal
        isOpen={modalConfig.isOpen}
        onClose={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
        title={modalConfig.title}
      >
        <div className="text-center py-4">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <p className="text-on-surface-variant mb-6">{modalConfig.message}</p>
          <button
            onClick={() => setModalConfig((prev) => ({ ...prev, isOpen: false }))}
            className="w-full bg-primary text-white font-semibold py-3 rounded-xl hover:bg-primary-container transition-colors"
          >
            Đã hiểu
          </button>
        </div>
      </Modal>
    </div>
  );
}
