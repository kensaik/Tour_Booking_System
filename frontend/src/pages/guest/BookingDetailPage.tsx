import { useParams, Link, useNavigate } from "react-router-dom";
import { ArrowLeft, MapPin, Calendar, Users, CreditCard, Printer } from "lucide-react";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { GuestService } from "@/services/guest.service";
import { formatPrice, formatDate } from "@/lib/format";
import { canPayBooking } from "@/lib/status";
import { canCancelBooking, cancelledByCompany, refundLabel } from "@/lib/cancellation";
import CancelBookingModal from "@/components/ui/CancelBookingModal";
import ReviewModal from "@/components/ui/ReviewModal";
import ReviewReplyBox from "@/components/ui/ReviewReplyBox";
import Stars from "@/components/ui/Stars";
import Toast from "@/components/ui/Toast";
import { resumeCheckoutState } from "@/lib/checkout";
import StatusBadge from "@/components/ui/StatusBadge";
import LoadingState from "@/components/ui/LoadingState";
import ErrorState from "@/components/ui/ErrorState";

export default function BookingDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [showCancel, setShowCancel] = useState(false);
  const [showReview, setShowReview] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const {
    data: response,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["booking", id],
    queryFn: () => GuestService.getBookingDetail(id as string),
    enabled: !!id,
  });

  if (isLoading) return <LoadingState message="Đang tải chi tiết đơn hàng..." />;
  if (error || !response?.booking) return <ErrorState message="Không tìm thấy đơn hàng này." />;

  const booking = response.booking;

  return (
    <div className="min-h-screen pt-20 pb-16 bg-surface-container-low">
      <div className="max-w-[1000px] mx-auto px-4 md:px-8 py-8">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-6 print:hidden">
          <Link
            to="/my-trips"
            className="inline-flex items-center gap-2 text-on-surface-variant hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Quay lại danh sách
          </Link>
          <button
            onClick={() => window.print()}
            className="flex items-center gap-2 px-4 py-2 border border-outline-variant rounded-lg hover:bg-white transition-colors text-sm font-medium"
          >
            <Printer className="w-4 h-4" />
            In đơn đặt tour
          </button>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
              <div className="flex flex-wrap justify-between items-start gap-4 mb-6">
                <div>
                  <div className="flex items-center gap-2 mb-2">
                    <span className="text-sm text-on-surface-variant">Mã đặt tour:</span>
                    <span className="font-bold text-primary">#{booking.id}</span>
                  </div>
                  <h1 className="text-2xl font-bold text-on-surface">{booking.tour?.name}</h1>
                </div>
                <div className="text-right">
                  <div className="mb-2">
                    <StatusBadge status={booking.booking_status} type="booking" />
                  </div>
                  <div className="text-sm text-on-surface-variant">
                    Đặt ngày: {formatDate(booking.created_at)}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 md:grid-cols-3 gap-6 pt-6 border-t border-outline-variant">
                <div>
                  <p className="text-xs text-on-surface-variant mb-1 flex items-center gap-1">
                    <Calendar className="w-3 h-3" /> Ngày khởi hành
                  </p>
                  <p className="font-semibold">{formatDate(booking.departure?.start_date)}</p>
                </div>
                <div>
                  <p className="text-xs text-on-surface-variant mb-1 flex items-center gap-1">
                    <Users className="w-3 h-3" /> Số lượng khách
                  </p>
                  <p className="font-semibold">{booking.num_people} người</p>
                </div>
                <div>
                  <p className="text-xs text-on-surface-variant mb-1 flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> Điểm đến
                  </p>
                  <p className="font-semibold">{booking.tour?.destination || "N/A"}</p>
                </div>
              </div>
            </div>

            {(booking.can_review || booking.review) && (
              <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm print:hidden">
                <h2 className="text-lg font-bold text-on-surface mb-2">Đánh giá của bạn</h2>
                {booking.review ? (
                  <>
                    <Stars rating={booking.review.rating} />
                    {booking.review.comment && (
                      <p className="mt-2 text-on-surface-variant whitespace-pre-line break-words">
                        {booking.review.comment}
                      </p>
                    )}
                    <ReviewReplyBox reply={booking.review.reply} />
                    {booking.review.is_hidden && (
                      <p className="mt-3 text-sm text-error">
                        Quản trị viên đã ẩn đánh giá này khỏi trang tour. Nếu bạn cho là nhầm, hãy
                        gửi tin nhắn ở trang Liên hệ.
                      </p>
                    )}
                  </>
                ) : (
                  <p className="text-on-surface-variant">
                    Chuyến đi đã kết thúc. Nhận xét của bạn giúp khách sau chọn tour dễ hơn.
                  </p>
                )}
                {booking.can_review && (
                  <button
                    onClick={() => setShowReview(true)}
                    className="block mt-4 px-4 py-2 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-colors text-sm font-medium"
                  >
                    {booking.review ? "Sửa đánh giá" : "Viết đánh giá"}
                  </button>
                )}
              </div>
            )}

            <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-on-surface mb-4">Thông tin liên hệ</h2>
              <div className="space-y-3">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Họ và tên</span>
                  <span className="font-medium">{booking.contact_name}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Email</span>
                  <span className="font-medium">{booking.contact_email}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Số điện thoại</span>
                  <span className="font-medium">{booking.contact_phone}</span>
                </div>
                {booking.notes && (
                  <div className="pt-2">
                    <p className="text-xs text-on-surface-variant mb-1">Ghi chú:</p>
                    <p className="text-sm p-3 bg-surface-container-low rounded-lg italic">
                      "{booking.notes}"
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="lg:col-span-1 space-y-6">
            <div className="bg-surface-container-lowest rounded-xl p-6 shadow-sm">
              <h2 className="text-lg font-bold text-on-surface mb-4">Thanh toán</h2>
              <div className="space-y-3 mb-6">
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Tổng cộng</span>
                  <span className="font-bold text-lg">{formatPrice(booking.total_price)}</span>
                </div>
                <div className="flex justify-between items-center">
                  <span className="text-on-surface-variant">Trạng thái</span>
                  <StatusBadge status={booking.payment_status} type="payment" />
                </div>
              </div>

              {canPayBooking(booking) && (
                <button
                  onClick={() => navigate("/checkout", { state: resumeCheckoutState(booking) })}
                  className="w-full bg-primary hover:bg-primary-container text-white font-semibold py-3 rounded-lg transition-colors print:hidden"
                >
                  Thanh toán ngay
                </button>
              )}

              {canCancelBooking(booking) && (
                <button
                  onClick={() => setShowCancel(true)}
                  className="w-full mt-3 border border-error/40 text-error hover:bg-error-container/40 font-semibold py-3 rounded-lg transition-colors print:hidden"
                >
                  Hủy đơn
                </button>
              )}

              {booking.cancellation && (
                <div className="space-y-3 border-t border-outline-variant pt-4 text-sm">
                  <p className="font-semibold text-on-surface">
                    {cancelledByCompany(booking.cancellation)
                      ? "Công ty đã hủy đơn này, bạn được hoàn toàn bộ số tiền đã trả"
                      : "Bạn đã hủy đơn này"}
                  </p>
                  {!cancelledByCompany(booking.cancellation) && (
                    <div className="flex justify-between gap-4">
                      <span className="text-on-surface-variant">Phí hủy</span>
                      <span className="font-medium">
                        {formatPrice(booking.cancellation.fee_amount)}
                      </span>
                    </div>
                  )}
                  <div className="flex justify-between gap-4">
                    <span className="text-on-surface-variant">Số tiền hoàn</span>
                    <span className="font-medium">
                      {formatPrice(booking.cancellation.refund_amount)}
                    </span>
                  </div>
                  <p className="text-on-surface-variant">{refundLabel(booking.cancellation)}</p>
                </div>
              )}
            </div>

            <div className="bg-primary/5 border border-primary/20 rounded-xl p-6 print:hidden">
              <h3 className="font-bold text-primary mb-2 flex items-center gap-2">
                <CreditCard className="w-4 h-4" /> Hỗ trợ khách hàng
              </h3>
              <p className="text-sm text-on-surface-variant mb-4">
                Nếu bạn có bất kỳ thắc mắc nào về đơn hàng này, vui lòng liên hệ với chúng tôi.
              </p>
              <Link to="/contact" className="text-sm font-bold text-primary hover:underline">
                Gửi hỗ trợ →
              </Link>
            </div>
          </div>
        </div>
      </div>

      {showCancel && (
        <CancelBookingModal
          bookingId={booking.id}
          onClose={() => setShowCancel(false)}
          onCancelled={() => {
            setShowCancel(false);
            setNotice("Đã hủy đơn");
          }}
        />
      )}
      {showReview && (
        <ReviewModal
          bookingId={booking.id}
          tourName={booking.tour?.name}
          review={booking.review}
          onClose={() => setShowReview(false)}
          onSaved={() => {
            setShowReview(false);
            setNotice("Cảm ơn bạn đã đánh giá");
          }}
        />
      )}
      {notice && <Toast message={notice} type="success" onClose={() => setNotice(null)} />}
    </div>
  );
}
