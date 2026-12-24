import { Link, useNavigate } from "react-router-dom";
import { Calendar, Users, Eye } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { GuestService } from "@/services/guest.service";
import { formatPrice, formatDate } from "@/lib/format";
import { canPayBooking, hasStatus } from "@/lib/status";
import { resumeCheckoutState } from "@/lib/checkout";
import StatusBadge from "@/components/ui/StatusBadge";
import { useAuthStore } from "@/stores/authStore";
import LoadingState from "@/components/ui/LoadingState";
import ErrorState from "@/components/ui/ErrorState";
import EmptyState from "@/components/ui/EmptyState";
import TourImage from "@/components/ui/TourImage";

interface Booking {
  id: number;
  booking_status: string;
  payment_status: string;
  num_people: number;
  total_price: number;
  can_review?: boolean; // the trip is over
  review?: { rating: number } | null;
  tour?: {
    id: number;
    name: string;
    image_url?: string;
  };
  departure?: {
    id: number;
    start_date: string;
  };
}

export default function MyTripsPage() {
  const navigate = useNavigate();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);

  const {
    data: response,
    isLoading,
    error,
  } = useQuery({
    queryKey: ["my-bookings"],
    queryFn: () => GuestService.getMyBookings(),
    enabled: isAuthenticated,
  });

  const bookings: Booking[] = response?.bookings || [];

  const isPast = (booking: Booking) =>
    hasStatus(booking.booking_status, "completed", "cancelled") || !!booking.can_review;
  const activeTrips = bookings.filter((booking) => !isPast(booking));
  const pastTrips = bookings.filter(isPast);

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen pt-20 pb-16">
        <div className="max-w-[1440px] mx-auto px-4 md:px-8">
          <EmptyState
            title="Vui lòng đăng nhập"
            description="Bạn cần đăng nhập để xem chuyến đi của mình."
            actionLabel="Đăng nhập ngay"
            onAction={() => navigate("/login")}
          />
        </div>
      </div>
    );
  }

  if (isLoading) return <LoadingState message="Đang tải danh sách chuyến đi..." />;
  if (error) return <ErrorState message="Lỗi khi tải danh sách chuyến đi." />;

  return (
    <div className="min-h-screen pt-20 pb-16">
      <div className="max-w-[1440px] mx-auto px-4 md:px-8">
        <h1 className="text-3xl font-bold text-on-surface mb-8">Chuyến đi của tôi</h1>

        <section className="mb-12">
          <h2 className="text-xl font-semibold text-on-surface mb-4">Chuyến đi sắp tới</h2>
          {activeTrips.length > 0 ? (
            <div className="space-y-4">
              {activeTrips.map((booking) => (
                <div
                  key={booking.id}
                  className="bg-surface-container-lowest rounded-xl overflow-hidden tour-card-shadow"
                >
                  <div className="flex flex-col md:flex-row">
                    <div className="relative w-full md:w-64 h-48 md:h-auto flex-shrink-0 bg-slate-200">
                      <TourImage
                        src={booking.tour?.image_url}
                        alt={booking.tour?.name ?? "Tour"}
                        className="w-full h-full"
                      />
                      <div className="absolute top-3 left-3">
                        <StatusBadge
                          status={booking.booking_status}
                          type="booking"
                          showIcon={false}
                        />
                      </div>
                    </div>
                    <div className="p-5 flex-1">
                      <div className="flex flex-wrap justify-between gap-4 mb-4">
                        <div>
                          <p className="text-xs text-on-surface-variant mb-1">Mã đặt tour</p>
                          <p className="font-bold text-primary">#{booking.id}</p>
                        </div>
                        <div>
                          <p className="text-xs text-on-surface-variant mb-1">Ngày khởi hành</p>
                          <p className="font-medium flex items-center gap-1">
                            <Calendar className="w-4 h-4 text-secondary" />
                            {booking.departure ? formatDate(booking.departure.start_date) : "N/A"}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-on-surface-variant mb-1">Số khách</p>
                          <p className="font-medium flex items-center gap-1">
                            <Users className="w-4 h-4 text-secondary" />
                            {booking.num_people} người
                          </p>
                        </div>
                        <div>
                          <p className="text-xs text-on-surface-variant mb-1">Tổng thanh toán</p>
                          <p className="text-xl font-bold text-primary">
                            {formatPrice(booking.total_price)}
                          </p>
                        </div>
                      </div>
                      <h3 className="text-lg font-semibold text-on-surface mb-2">
                        {booking.tour?.name}
                      </h3>
                      <div className="flex gap-3">
                        <button
                          onClick={() => navigate(`/bookings/${booking.id}`)}
                          className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary-container transition-colors text-sm font-medium"
                        >
                          <Eye className="w-4 h-4" />
                          Chi tiết
                        </button>
                        {canPayBooking(booking) && (
                          <Link
                            to="/checkout"
                            state={resumeCheckoutState(booking)}
                            className="flex items-center gap-2 px-4 py-2 border border-primary text-primary rounded-lg hover:bg-primary/10 transition-colors text-sm font-medium"
                          >
                            Thanh toán ngay
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState
              title="Bạn chưa có chuyến đi nào sắp tới"
              description="Hãy khám phá các tour hấp dẫn và bắt đầu hành trình của bạn ngay."
              actionLabel="Khám phá tour ngay"
              onAction={() => navigate("/tours")}
            />
          )}
        </section>

        <section>
          <h2 className="text-xl font-semibold text-on-surface mb-4">Đã hoàn thành hoặc đã hủy</h2>
          {pastTrips.length > 0 ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {pastTrips.map((booking) => (
                <div
                  key={booking.id}
                  className="bg-surface-container-lowest rounded-xl overflow-hidden tour-card-shadow opacity-75"
                >
                  <div className="relative h-40 bg-slate-200">
                    <TourImage
                      src={booking.tour?.image_url}
                      alt={booking.tour?.name ?? "Tour"}
                      className="w-full h-full grayscale"
                    />
                    <div className="absolute top-3 left-3">
                      <StatusBadge
                        status={booking.booking_status}
                        type="booking"
                        showIcon={false}
                      />
                    </div>
                  </div>
                  <div className="p-4">
                    <p className="text-xs text-on-surface-variant mb-1">#{booking.id}</p>
                    <h3 className="font-medium text-on-surface line-clamp-1 mb-2">
                      <Link to={`/bookings/${booking.id}`} className="hover:text-primary">
                        {booking.tour?.name}
                      </Link>
                    </h3>
                    <div className="flex justify-between items-center text-sm">
                      <span className="text-on-surface-variant">
                        {booking.departure ? formatDate(booking.departure.start_date) : "N/A"}
                      </span>
                      <span className="font-medium">{formatPrice(booking.total_price)}</span>
                    </div>
                    {booking.can_review && !booking.review && (
                      <Link
                        to={`/bookings/${booking.id}`}
                        className="inline-block mt-3 text-sm font-semibold text-primary hover:underline"
                      >
                        Viết đánh giá
                      </Link>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <p className="text-on-surface-variant">Chưa có chuyến đi nào trong lịch sử.</p>
          )}
        </section>
      </div>
    </div>
  );
}
