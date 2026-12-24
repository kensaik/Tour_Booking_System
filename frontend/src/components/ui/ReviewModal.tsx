import { useState } from "react";
import { Star } from "lucide-react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { GuestService } from "@/services/guest.service";
import Modal from "./Modal";

interface ReviewModalProps {
  bookingId: number;
  tourName: string;
  review?: { rating: number; comment: string } | null;
  onClose: () => void;
  onSaved: () => void;
}

export default function ReviewModal({
  bookingId,
  tourName,
  review,
  onClose,
  onSaved,
}: ReviewModalProps) {
  const queryClient = useQueryClient();
  const [rating, setRating] = useState(review?.rating ?? 0);
  const [comment, setComment] = useState(review?.comment ?? "");

  const save = useMutation({
    mutationFn: () => GuestService.saveReview(bookingId, rating, comment),
    onSuccess: () => {
      for (const key of ["my-bookings", "booking", "tour", "tours", "tour-reviews"]) {
        queryClient.invalidateQueries({ queryKey: [key] });
      }
      onSaved();
    },
  });
  const failure = save.error as { response?: { data?: { message?: string } } } | null;

  return (
    <Modal isOpen onClose={onClose} title="Đánh giá chuyến đi" disableBackdropClose>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save.mutate();
        }}
      >
        {failure && (
          <p
            role="alert"
            className="bg-error-container text-on-error-container p-3 rounded-lg text-sm"
          >
            {failure.response?.data?.message || "Không gửi được đánh giá. Vui lòng thử lại."}
          </p>
        )}

        <fieldset>
          <legend className="font-medium mb-2">{tourName}</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <label
                key={value}
                className="cursor-pointer p-1 rounded-lg focus-within:ring-2 focus-within:ring-primary"
              >
                <input
                  type="radio"
                  name="rating"
                  value={value}
                  checked={rating === value}
                  onChange={() => setRating(value)}
                  aria-label={`${value} sao`}
                  className="sr-only"
                />
                <Star
                  aria-hidden
                  className={`w-8 h-8 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-on-surface-variant"}`}
                />
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="review-comment" className="block text-sm font-medium mb-2">
            Nhận xét (không bắt buộc)
          </label>
          <textarea
            id="review-comment"
            rows={5}
            maxLength={1000}
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="w-full px-4 py-3 rounded-lg border border-outline-variant bg-white focus:ring-2 focus:ring-primary outline-none"
          />
          <p className="text-xs text-on-surface-variant mt-1">
            Đánh giá hiện công khai ở trang tour, kèm tên viết gọn của bạn (ví dụ "An N.").
          </p>
        </div>

        <button
          type="submit"
          disabled={rating === 0 || save.isPending}
          className="w-full bg-primary hover:bg-primary-container text-white font-semibold py-3 rounded-xl transition-colors disabled:opacity-50"
        >
          {save.isPending ? "Đang gửi..." : review ? "Lưu đánh giá" : "Gửi đánh giá"}
        </button>
      </form>
    </Modal>
  );
}
