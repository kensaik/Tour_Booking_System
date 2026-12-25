import CompanyLayout from "@/components/company/CompanyLayout";
import { Search, Download, Eye, CheckCircle, XCircle } from "lucide-react";
import { useQuery } from "@tanstack/react-query";
import { CompanyService } from "@/services/company.service";
import { formatPrice, formatDate } from "@/lib/format";
import { BOOKING_STATUS, PAYMENT_STATUS, hasStatus } from "@/lib/status";
import { cancelledByCompany, refundLabel, type BookingCancellation } from "@/lib/cancellation";
import { downloadCsv } from "@/lib/csv";
import StatusBadge from "@/components/ui/StatusBadge";
import Modal from "@/components/ui/Modal";
import LoadingState from "@/components/ui/LoadingState";
import ErrorState from "@/components/ui/ErrorState";
import PageHeader from "@/components/ui/PageHeader";
import { useState } from "react";
import Toast, { ToastType } from "@/components/ui/Toast";
import ConfirmModal from "@/components/ui/ConfirmModal";

interface Booking {
  id: number;
  booking_status: string;
  payment_status: string;
  num_people: number;
  total_price: number;
  tour?: {
    name: string;
  };
  guest_name: string;
  guest_phone?: string;
  departure?: {
    start_date: string;
  };
  contact_name?: string | null;
  contact_email?: string | null;
  contact_phone?: string | null;
  cancellation?: BookingCancellation | null;
}

export default function CompanyBookingsPage() {
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("Tất cả trạng thái");
  const [paymentFilter, setPaymentFilter] = useState("Tất cả thanh toán");
  const [confirmCancelId, setConfirmCancelId] = useState<number | null>(null);
  const [toast, setToast] = useState<{ message: string; type: ToastType } | null>(null);
  const [isRefunding, setIsRefunding] = useState(false);
  const [viewingBooking, setViewingBooking] = useState<Booking | null>(null);

  const {
    data: response,
    isLoading,
    error,
    refetch,
  } = useQuery({
    queryKey: ["company-bookings"],
    queryFn: () => CompanyService.getCompanyBookings(),
  });

  const bookings: Booking[] = response?.bookings || [];

  const filteredBookings = bookings.filter((booking) => {
    const searchStr = searchTerm.toLowerCase();
    const matchesSearch =
      (booking.guest_name || "").toLowerCase().includes(searchStr) ||
      (booking.guest_phone || "").includes(searchStr) ||
      `#${booking.id}`.includes(searchStr);

    const matchesStatus =
      statusFilter === "Tất cả trạng thái" ||
      (statusFilter === "Đã xác nhận" && hasStatus(booking.booking_status, "confirmed")) ||
      (statusFilter === "Chờ xác nhận" && hasStatus(booking.booking_status, "pending")) ||
      (statusFilter === "Đã hủy" && hasStatus(booking.booking_status, "cancelled"));

    const matchesPayment =
      paymentFilter === "Tất cả thanh toán" ||
      (paymentFilter === "Đã thanh toán" && hasStatus(booking.payment_status, "fully_paid")) ||
      (paymentFilter === "Chưa thanh toán" &&
        hasStatus(booking.payment_status, "unpaid", "pending")) ||
      (paymentFilter === "Chờ hoàn tiền" &&
        hasStatus(booking.cancellation?.refund_status, "pending"));

    return matchesSearch && matchesStatus && matchesPayment;
  });

  const cancellingPaidBooking = bookings.some(
    (booking) =>
      booking.id === confirmCancelId &&
      hasStatus(booking.payment_status, "fully_paid", "deposit_paid"),
  );

  const handleUpdateStatus = async (id: number, status: string) => {
    try {
      await CompanyService.updateBookingStatus(id, status);
      const { data } = await refetch();
      const updated = data?.bookings?.find((booking: Booking) => booking.id === id);
      const owesRefund = hasStatus(updated?.cancellation?.refund_status, "pending");
      setToast({
        message:
          status === "confirmed"
            ? "Xác nhận đơn thành công"
            : owesRefund
              ? "Đã hủy đơn. Bạn cần hoàn tiền cho khách."
              : "Đã hủy đơn đặt tour",
        type: "success",
      });
    } catch {
      setToast({ message: "Lỗi khi cập nhật trạng thái", type: "error" });
    } finally {
      setConfirmCancelId(null);
    }
  };

  const handleRefunded = async (id: number) => {
    setIsRefunding(true);
    try {
      await CompanyService.markRefunded(id);
      setToast({ message: "Đã ghi nhận hoàn tiền", type: "success" });
      setViewingBooking(null);
      refetch();
    } catch (err) {
      const apiErr = err as { response?: { data?: { message?: string } } };
      setToast({
        message: apiErr.response?.data?.message || "Không ghi nhận được. Vui lòng thử lại.",
        type: "error",
      });
    } finally {
      setIsRefunding(false);
    }
  };

  const handleExport = () => {
    if (filteredBookings.length === 0) {
      setToast({ message: "Không có đơn nào để xuất", type: "error" });
      return;
    }

    const today = new Date().toLocaleDateString("en-CA");
    downloadCsv(`don-dat-tour-${today}.csv`, [
      [
        "Mã đơn",
        "Khách hàng",
        "Số điện thoại",
        "Tour",
        "Ngày khởi hành",
        "Số khách",
        "Tổng tiền (VNĐ)",
        "Trạng thái",
        "Thanh toán",
      ],
      ...filteredBookings.map((booking) => [
        booking.id,
        booking.guest_name,
        booking.guest_phone,
        booking.tour?.name,
        booking.departure ? formatDate(booking.departure.start_date) : "",
        booking.num_people,
        booking.total_price,
        BOOKING_STATUS[booking.booking_status.toLowerCase()]?.label ?? booking.booking_status,
        PAYMENT_STATUS[booking.payment_status.toLowerCase()]?.label ?? booking.payment_status,
      ]),
    ]);
    setToast({
      message: `Đã xuất ${filteredBookings.length} đơn ra file CSV, mở được bằng Excel`,
      type: "success",
    });
  };

  if (isLoading)
    return (
      <CompanyLayout>
        <LoadingState message="Đang tải danh sách đặt tour..." />
      </CompanyLayout>
    );
  if (error)
    return (
      <CompanyLayout>
        <ErrorState message="Lỗi tải danh sách đặt tour." />
      </CompanyLayout>
    );

  return (
    <CompanyLayout>
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-8">
        <PageHeader
          title="Quản lý Đặt tour"
          description="Xem và quản lý các đơn đặt tour của công ty"
        />
        <button
          onClick={handleExport}
          className="inline-flex items-center gap-2 bg-surface-container-lowest hover:bg-surface-container text-on-surface font-medium px-4 py-2 rounded-lg border border-outline-variant transition-colors disabled:opacity-50"
        >
          <Download className="w-4 h-4" />
          Xuất Excel
        </button>
      </div>

      <div className="bg-surface-container-lowest rounded-xl p-4 shadow-sm border border-outline-variant mb-6">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-on-surface-variant" />
            <input
              type="text"
              placeholder="Tìm theo tên, SĐT, mã đặt tour..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-outline-variant rounded-lg bg-surface-container-lowest focus:ring-2 focus:ring-primary focus:border-primary outline-none transition-all"
            />
          </div>
          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-outline-variant rounded-lg bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none transition-all"
          >
            <option>Tất cả trạng thái</option>
            <option>Đã xác nhận</option>
            <option>Chờ xác nhận</option>
            <option>Đã hủy</option>
          </select>
          <select
            aria-label="Lọc theo thanh toán"
            value={paymentFilter}
            onChange={(e) => setPaymentFilter(e.target.value)}
            className="px-4 py-2 border border-outline-variant rounded-lg bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none transition-all"
          >
            <option>Tất cả thanh toán</option>
            <option>Đã thanh toán</option>
            <option>Chưa thanh toán</option>
            <option>Chờ hoàn tiền</option>
          </select>
        </div>
      </div>

      <div className="bg-surface-container-lowest rounded-xl shadow-sm border border-outline-variant overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-surface-container border-b border-outline-variant">
              <tr>
                <th className="text-left px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Mã đặt tour
                </th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Tour
                </th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Khách hàng
                </th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Ngày khởi hành
                </th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Số khách
                </th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Tổng tiền
                </th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Trạng thái
                </th>
                <th className="text-left px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Thanh toán
                </th>
                <th className="text-right px-6 py-4 text-xs font-semibold text-on-surface-variant uppercase tracking-wider">
                  Thao tác
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-outline-variant">
              {filteredBookings.map((booking) => (
                <tr key={booking.id} className="hover:bg-surface-container-low transition-colors">
                  <td className="px-6 py-4 font-mono text-sm font-medium text-primary">
                    #{booking.id}
                  </td>
                  <td className="px-6 py-4 font-medium text-on-surface">{booking.tour?.name}</td>
                  <td className="px-6 py-4">
                    <div>
                      <p className="font-medium text-on-surface">{booking.guest_name}</p>
                      <p className="text-sm text-on-surface-variant">
                        {booking.guest_phone || "N/A"}
                      </p>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-on-surface">
                    {booking.departure ? formatDate(booking.departure.start_date) : "N/A"}
                  </td>
                  <td className="px-6 py-4 text-on-surface text-center">{booking.num_people}</td>
                  <td className="px-6 py-4 font-semibold text-primary">
                    {formatPrice(booking.total_price)}
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={booking.booking_status} type="booking" />
                  </td>
                  <td className="px-6 py-4">
                    <StatusBadge status={booking.payment_status} type="payment" showIcon={false} />
                    {hasStatus(booking.cancellation?.refund_status, "pending") && (
                      <p className="text-xs font-medium text-amber-700 mt-1">
                        Chờ hoàn {formatPrice(booking.cancellation!.refund_amount)}
                      </p>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center justify-end gap-2">
                      <button
                        onClick={() => setViewingBooking(booking)}
                        aria-label="Xem chi tiết"
                        className="p-2 hover:bg-surface-container rounded-lg text-on-surface-variant hover:text-on-surface"
                      >
                        <Eye className="w-4 h-4" />
                      </button>
                      {hasStatus(booking.booking_status, "pending") && (
                        <>
                          <button
                            onClick={() => handleUpdateStatus(booking.id, "confirmed")}
                            aria-label="Xác nhận đặt tour"
                            className="p-2 hover:bg-primary/10 rounded-lg text-primary transition-colors"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => setConfirmCancelId(booking.id)}
                            aria-label="Hủy đặt tour"
                            className="p-2 hover:bg-error-container rounded-lg text-error transition-colors"
                          >
                            <XCircle className="w-4 h-4" />
                          </button>
                        </>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredBookings.length === 0 && (
            <div className="text-center py-20 text-on-surface-variant italic">
              Không tìm thấy đơn đặt tour nào phù hợp.
            </div>
          )}
        </div>
      </div>

      <ConfirmModal
        isOpen={!!confirmCancelId}
        title="Xác nhận hủy đơn"
        message={`Bạn có chắc chắn muốn hủy đơn đặt tour này không? Hành động này sẽ hoàn lại chỗ trống cho tour.${
          cancellingPaidBooking
            ? " Khách đã trả tiền nên công ty phải hoàn lại toàn bộ, và đơn không mở lại được."
            : ""
        }`}
        onConfirm={() => confirmCancelId && handleUpdateStatus(confirmCancelId, "cancelled")}
        onClose={() => setConfirmCancelId(null)}
        type="danger"
        cancelLabel="Đóng"
      />

      <Modal
        isOpen={!!viewingBooking}
        onClose={() => setViewingBooking(null)}
        title={`Chi tiết đơn hàng #${viewingBooking?.id}`}
      >
        {viewingBooking && (
          <div className="space-y-6">
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-on-surface-variant mb-1 font-semibold uppercase text-[10px]">
                  Khách hàng
                </p>
                <p className="font-bold text-base">{viewingBooking.guest_name}</p>
                <p className="">{viewingBooking.guest_phone || "N/A"}</p>
              </div>
              <div>
                <p className="text-on-surface-variant mb-1 font-semibold uppercase text-[10px]">
                  Tour
                </p>
                <p className="font-bold text-base line-clamp-1">{viewingBooking.tour?.name}</p>
                <p className="">
                  {viewingBooking.departure
                    ? formatDate(viewingBooking.departure.start_date)
                    : "N/A"}
                </p>
              </div>
            </div>

            <div className="bg-surface-container-low p-5 rounded-2xl space-y-3 text-sm">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Số người</span>
                <span className="font-medium">{viewingBooking.num_people} người</span>
              </div>
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Giá mỗi người</span>
                <span className="font-medium">
                  {formatPrice(viewingBooking.total_price / viewingBooking.num_people)}
                </span>
              </div>
              <div className="flex justify-between border-t border-outline-variant pt-3 mt-1 font-bold text-lg">
                <span>Tổng cộng</span>
                <span className="text-primary">{formatPrice(viewingBooking.total_price)}</span>
              </div>
            </div>

            <div>
              <p className="text-on-surface-variant mb-3 font-semibold uppercase text-[10px]">
                Trạng thái hệ thống
              </p>
              <div className="flex gap-6">
                <div className="flex-1">
                  <p className="text-[10px] text-on-surface-variant mb-1.5">Đơn hàng</p>
                  <StatusBadge status={viewingBooking.booking_status} type="booking" />
                </div>
                <div className="flex-1">
                  <p className="text-[10px] text-on-surface-variant mb-1.5">Thanh toán</p>
                  <StatusBadge
                    status={viewingBooking.payment_status}
                    type="payment"
                    showIcon={false}
                  />
                </div>
              </div>
            </div>

            {viewingBooking.cancellation && (
              <div className="border border-outline-variant p-5 rounded-2xl space-y-2 text-sm">
                <p className="font-bold">
                  {cancelledByCompany(viewingBooking.cancellation) ? "Công ty" : "Khách"} đã hủy
                  ngày {formatDate(`${viewingBooking.cancellation.cancelled_at}Z`)}
                </p>
                <div className="flex justify-between">
                  <span className="text-on-surface-variant">Khách đã trả</span>
                  <span>{formatPrice(viewingBooking.cancellation.paid_amount)}</span>
                </div>
                {!cancelledByCompany(viewingBooking.cancellation) && (
                  <div className="flex justify-between">
                    <span className="text-on-surface-variant">
                      Phí hủy {viewingBooking.cancellation.fee_percent}%
                    </span>
                    <span>{formatPrice(viewingBooking.cancellation.fee_amount)}</span>
                  </div>
                )}
                <div className="flex justify-between font-bold">
                  <span>Cần hoàn cho khách</span>
                  <span className="text-primary">
                    {formatPrice(viewingBooking.cancellation.refund_amount)}
                  </span>
                </div>
                <p className="text-on-surface-variant">
                  {refundLabel(viewingBooking.cancellation)}
                </p>
                {hasStatus(viewingBooking.cancellation.refund_status, "pending") && (
                  <>
                    <p className="text-on-surface-variant">
                      Liên hệ: {viewingBooking.contact_name || viewingBooking.guest_name},{" "}
                      {viewingBooking.contact_phone || viewingBooking.guest_phone || "chưa có SĐT"}
                      {viewingBooking.contact_email && `, ${viewingBooking.contact_email}`}
                    </p>
                    <button
                      onClick={() => handleRefunded(viewingBooking.id)}
                      disabled={isRefunding}
                      className="w-full bg-primary hover:bg-primary-container text-white font-bold py-3 rounded-xl transition-colors disabled:opacity-50"
                    >
                      {isRefunding ? "Đang lưu..." : "Tôi đã hoàn tiền cho khách"}
                    </button>
                  </>
                )}
              </div>
            )}

            {hasStatus(viewingBooking.booking_status, "pending") ? (
              <div className="flex gap-3 mt-6">
                <button
                  onClick={() => {
                    handleUpdateStatus(viewingBooking.id, "confirmed");
                    setViewingBooking(null);
                  }}
                  className="flex-1 bg-primary hover:bg-primary-container text-white font-bold py-3 rounded-xl transition-all shadow-md hover:shadow-lg active:scale-95"
                >
                  Xác nhận đơn
                </button>
                <button
                  onClick={() => {
                    setConfirmCancelId(viewingBooking.id);
                    setViewingBooking(null);
                  }}
                  className="flex-1 bg-error-container/10 hover:bg-error-container/20 text-error font-bold py-3 rounded-xl transition-all border border-error/20"
                >
                  Hủy đơn
                </button>
              </div>
            ) : (
              <button
                onClick={() => setViewingBooking(null)}
                className="w-full bg-surface-container hover:bg-surface-container-high text-on-surface font-semibold py-3 rounded-xl transition-colors mt-4"
              >
                Đóng
              </button>
            )}
          </div>
        )}
      </Modal>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </CompanyLayout>
  );
}
