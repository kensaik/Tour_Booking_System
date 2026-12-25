import { useState } from "react";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import CompanyLayout from "@/components/company/CompanyLayout";
import EmptyState from "@/components/ui/EmptyState";
import ErrorState from "@/components/ui/ErrorState";
import LoadMoreReviews from "@/components/ui/LoadMoreReviews";
import LoadingState from "@/components/ui/LoadingState";
import PageHeader from "@/components/ui/PageHeader";
import ReviewContent from "@/components/ui/ReviewContent";
import { useReviewPages, type ManagedReview } from "@/lib/reviews";
import { CompanyService } from "@/services/company.service";

function ReplyForm({ review, onClose }: { review: ManagedReview; onClose: () => void }) {
  const queryClient = useQueryClient();
  const [content, setContent] = useState(review.reply?.content ?? "");

  const save = useMutation({
    mutationFn: () => CompanyService.replyToReview(review.id, content),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ["company-reviews"] });
      onClose();
    },
  });
  const failure = save.error as { response?: { data?: { message?: string } } } | null;

  return (
    <form
      className="mt-4 space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        save.mutate();
      }}
    >
      {failure && (
        <p role="alert" className="text-sm text-error">
          {failure.response?.data?.message || "Không gửi được câu trả lời. Vui lòng thử lại."}
        </p>
      )}
      <label htmlFor={`reply-${review.id}`} className="block text-sm font-medium">
        Câu trả lời (hiện công khai ở trang tour)
      </label>
      <textarea
        id={`reply-${review.id}`}
        rows={3}
        maxLength={1000}
        value={content}
        onChange={(e) => setContent(e.target.value)}
        className="w-full px-4 py-3 rounded-lg border border-outline-variant bg-white focus:ring-2 focus:ring-primary outline-none"
      />
      <div className="flex gap-3">
        <button
          type="submit"
          disabled={!content.trim() || save.isPending}
          className="px-4 py-2 bg-primary hover:bg-primary-container text-white rounded-lg text-sm font-medium transition-colors disabled:opacity-50"
        >
          {save.isPending ? "Đang gửi..." : "Gửi câu trả lời"}
        </button>
        <button
          type="button"
          onClick={onClose}
          className="px-4 py-2 text-sm font-medium text-on-surface-variant hover:underline"
        >
          Bỏ qua
        </button>
      </div>
    </form>
  );
}

export default function CompanyReviewsPage() {
  const [replyingId, setReplyingId] = useState<number | null>(null);
  const { reviews, error, isLoading, ...paging } = useReviewPages<ManagedReview>(
    ["company-reviews"],
    (page) => CompanyService.getReviews(page),
  );

  return (
    <CompanyLayout>
      <PageHeader
        title="Đánh giá của khách"
        description="Nhận xét của khách đã đi tour và câu trả lời của công ty"
      />

      {isLoading ? (
        <LoadingState message="Đang tải đánh giá..." />
      ) : error || !reviews ? (
        <ErrorState message="Không tải được đánh giá." />
      ) : reviews.length === 0 ? (
        <EmptyState
          title="Chưa có đánh giá nào"
          description="Khách viết được đánh giá sau khi chuyến đi kết thúc."
        />
      ) : (
        <>
          <ul className="space-y-4">
            {reviews.map((review) => (
              <li
                key={review.id}
                className="bg-surface-container-lowest rounded-xl p-6 border border-outline-variant shadow-sm"
              >
                <p className="text-sm text-on-surface-variant mb-2">
                  {review.tour.name} · Đơn #{review.booking_id}
                </p>
                <ReviewContent review={review} />
                {replyingId === review.id ? (
                  <ReplyForm review={review} onClose={() => setReplyingId(null)} />
                ) : (
                  <button
                    onClick={() => setReplyingId(review.id)}
                    className="block mt-4 text-sm font-medium text-primary hover:underline"
                  >
                    {review.reply ? "Sửa câu trả lời" : "Trả lời"}
                  </button>
                )}
              </li>
            ))}
          </ul>
          <LoadMoreReviews {...paging} />
        </>
      )}
    </CompanyLayout>
  );
}
