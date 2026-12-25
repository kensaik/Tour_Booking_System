import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import AdminLayout from "@/components/admin/AdminLayout";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import LoadMoreReviews from "@/components/ui/LoadMoreReviews";
import LoadingState from "@/components/ui/LoadingState";
import PageHeader from "@/components/ui/PageHeader";
import ReviewContent from "@/components/ui/ReviewContent";
import Toast from "@/components/ui/Toast";
import { useReviewPages, type ManagedReview } from "@/lib/reviews";
import { AdminService } from "@/services/admin.service";

export default function AdminReviewsPage() {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState("all");
  const [errorToast, setErrorToast] = useState(false);
  const isHidden = filter === "all" ? undefined : filter === "hidden";

  const { reviews, error, isLoading, ...paging } = useReviewPages<ManagedReview>(
    ["admin-reviews", filter],
    (page) => AdminService.getReviews(page, isHidden),
  );

  const setHidden = useMutation({
    mutationFn: (review: ManagedReview) =>
      AdminService.setReviewHidden(review.id, !review.is_hidden),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["admin-reviews"] }),
    onError: () => setErrorToast(true),
  });

  return (
    <AdminLayout>
      <div className="flex flex-wrap items-start justify-between gap-4 mb-6">
        <PageHeader
          title="Đánh giá tour"
          description="Ẩn đánh giá spam hoặc vi phạm. Đánh giá đã ẩn không hiện ở trang tour và không tính vào điểm."
        />
        <select
          aria-label="Lọc đánh giá"
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          className="px-4 py-2 border border-outline-variant rounded-lg bg-surface-container-lowest focus:ring-2 focus:ring-primary outline-none"
        >
          <option value="all">Tất cả đánh giá</option>
          <option value="shown">Đang hiện</option>
          <option value="hidden">Đã ẩn</option>
        </select>
      </div>

      {isLoading ? (
        <LoadingState message="Đang tải đánh giá..." />
      ) : error || !reviews ? (
        <ErrorState message="Không tải được đánh giá." />
      ) : reviews.length === 0 ? (
        <EmptyState title="Không có đánh giá nào" />
      ) : (
        <>
          <ul className="space-y-4">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant shadow-sm"
              >
                <div className="flex flex-wrap justify-between gap-2 mb-2 text-sm">
                  <p className="text-on-surface-variant">
                    {review.tour.name} · {review.tour.company_name} · Đơn #{review.booking_id}
                  </p>
                  {review.is_hidden && <p className="font-medium text-error">Đã ẩn</p>}
                </div>
                <ReviewContent review={review} />
                <button
                  onClick={() => setHidden.mutate(review)}
                  disabled={setHidden.isPending}
                  className={`block mt-4 text-sm font-medium hover:underline disabled:opacity-50 ${
                    review.is_hidden ? "text-primary" : "text-error"
                  }`}
                >
                  {review.is_hidden ? "Hiện lại" : "Ẩn đánh giá"}
                </button>
              </li>
            ))}
          </ul>
          <LoadMoreReviews {...paging} />
        </>
      )}

      {errorToast && (
        <Toast
          message="Không cập nhật được đánh giá. Hãy thử lại."
          type="error"
          onClose={() => setErrorToast(false)}
        />
      )}
    </AdminLayout>
  );
}
