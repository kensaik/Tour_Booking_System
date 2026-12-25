import { PublicService } from "@/services/public.service";
import { useReviewPages, type TourReview } from "@/lib/reviews";
import LoadMoreReviews from "./LoadMoreReviews";
import ReviewContent from "./ReviewContent";

export default function TourReviews({ tourId }: { tourId: number }) {
  const { reviews, error, isLoading, ...paging } = useReviewPages<TourReview>(
    ["tour-reviews", tourId],
    (page) => PublicService.getTourReviews(tourId, page),
  );

  if (isLoading) return <p className="text-on-surface-variant">Đang tải đánh giá...</p>;
  if (error || !reviews)
    return (
      <p role="alert" className="text-error">
        Không tải được đánh giá.
      </p>
    );

  return (
    <div>
      <ul className="divide-y divide-outline-variant">
        {reviews.map((review) => (
          <li key={review.id} className="py-4 first:pt-0">
            <ReviewContent review={review} />
          </li>
        ))}
      </ul>
      <LoadMoreReviews {...paging} />
    </div>
  );
}
