import { formatDate } from "@/lib/format";
import type { TourReview } from "@/lib/reviews";
import ReviewReplyBox from "./ReviewReplyBox";
import Stars from "./Stars";

export default function ReviewContent({ review }: { review: TourReview }) {
  return (
    <>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <span className="font-semibold text-on-surface">{review.guest_name}</span>
        <Stars rating={review.rating} />
        <span className="text-sm text-on-surface-variant">
          {formatDate(`${review.created_at}Z`)}
        </span>
      </div>
      {review.comment && (
        <p className="mt-2 text-on-surface-variant whitespace-pre-line break-words">
          {review.comment}
        </p>
      )}
      <ReviewReplyBox reply={review.reply} />
    </>
  );
}
