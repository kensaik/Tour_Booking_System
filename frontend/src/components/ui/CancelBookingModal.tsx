import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { formatPrice } from "@/lib/format";
import type { CancellationQuote } from "@/lib/cancellation";
import { GuestService } from "@/services/guest.service";
import CancellationPolicy from "./CancellationPolicy";
import Modal from "./Modal";

interface CancelBookingModalProps {
  bookingId: number;
  onClose: () => void;
  onCancelled: () => void;
}

type ApiError = {
  response?: { status?: number; data?: { message?: string; quote?: CancellationQuote } };
};

export default function CancelBookingModal({
  bookingId,
  onClose,
  onCancelled,
}: CancelBookingModalProps) {
  const queryClient = useQueryClient();
  const quoteKey = ["cancellation-quote", bookingId];

  const { data, isFetching, error } = useQuery<{ quote: CancellationQuote }>({
    queryKey: quoteKey,
    queryFn: () => GuestService.getCancellationQuote(bookingId),
    staleTime: 0,
    refetchOnWindowFocus: false,
  });
  const quote = data?.quote;

  const cancelBooking = useMutation({
    mutationFn: (refundAmount: number) => GuestService.cancelBooking(bookingId, refundAmount),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ["my-bookings"] });
      queryClient.invalidateQueries({ queryKey: ["booking", String(bookingId)] });
      onCancelled();
    },
    onError: (err) => {
      const newQuote = (err as ApiError).response?.data?.quote;
      if (newQuote) queryClient.setQueryData(quoteKey, { quote: newQuote });
    },
  });

  const failure = cancelBooking.error as ApiError | null;

  return (
    <Modal isOpen onClose={onClose} title={`Hủy đơn #${bookingId}`} disableBackdropClose>
      {isFetching ? (
        <p className="text-center text-on-surface-variant py-6">Đang tính số tiền hoàn...</p>
      ) : error || !quote ? (
        <p role="alert" className="text-center text-error py-6">
          Không tính được số tiền hoàn. Vui lòng đóng và thử lại.
        </p>
      ) : !quote.can_cancel ? (
        <p role="alert" className="text-center text-on-surface-variant py-6">
          {quote.error}
        </p>
      ) : (
        <div className="space-y-5">
          {failure && (
            <p
              role="alert"
              className="bg-error-container text-on-error-container p-3 rounded-lg text-sm"
            >
              {failure.response?.data?.message || "Không hủy được đơn. Vui lòng thử lại."}
            </p>
          )}

          {quote.paid_amount > 0 ? (
            <dl className="bg-surface-container-low p-4 rounded-xl space-y-2 text-sm">
              <div className="flex justify-between gap-4">
                <dt className="text-on-surface-variant">Đã thanh toán</dt>
                <dd className="font-medium">{formatPrice(quote.paid_amount)}</dd>
              </div>
              <div className="flex justify-between gap-4">
                <dt className="text-on-surface-variant">
                  Phí hủy {quote.fee_percent}% (trước {quote.days_before} ngày)
                </dt>
                <dd className="font-medium">{formatPrice(quote.fee_amount)}</dd>
              </div>
              <div className="flex justify-between gap-4 border-t border-outline-variant pt-2 text-base font-bold">
                <dt>Bạn được hoàn</dt>
                <dd className="text-primary">{formatPrice(quote.refund_amount)}</dd>
              </div>
            </dl>
          ) : (
            <p className="bg-surface-container-low p-4 rounded-xl text-sm">
              Đơn này chưa thanh toán nên bạn được hủy miễn phí.
            </p>
          )}

          {quote.paid_amount > 0 && <CancellationPolicy />}

          <p className="text-sm text-on-surface-variant">
            {quote.refund_amount > 0 && "Công ty tổ chức tour sẽ liên hệ để hoàn tiền cho bạn. "}
            Sau khi hủy, bạn không khôi phục lại đơn được.
          </p>

          <div className="space-y-3">
            <button
              onClick={() => cancelBooking.mutate(quote.refund_amount)}
              disabled={cancelBooking.isPending}
              className="w-full bg-error hover:bg-error/90 text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50"
            >
              {cancelBooking.isPending ? "Đang hủy..." : "Xác nhận hủy đơn"}
            </button>
            <button
              onClick={onClose}
              className="w-full text-sm text-on-surface-variant hover:underline"
            >
              Giữ lại đơn
            </button>
          </div>
        </div>
      )}
    </Modal>
  );
}
