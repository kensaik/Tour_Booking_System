import { useInfiniteQuery } from "@tanstack/react-query";
import { PublicService } from "@/services/public.service";
import { formatDate } from "@/lib/format";
import Stars from "./Stars";

interface TourReview {
  id: number;
  rating: number;
  comment: string;
  guest_name: string;
  created_at: string; // UTC, without the trailing Z
}

interface ReviewPage {
  reviews: TourReview[];
  pagination: { page: number; total_pages: number };
}

export default function TourReviews({ tourId }: { tourId: number }) {
  const { data, error, isLoading, hasNextPage, isFetchingNextPage, fetchNextPage } =
    useInfiniteQuery<ReviewPage>({
      queryKey: ["tour-reviews", tourId],
      queryFn: ({ pageParam }) => PublicService.getTourReviews(tourId, pageParam as number),
      initialPageParam: 1,
      getNextPageParam: ({ pagination }) =>
        pagination.page < pagination.total_pages ? pagination.page + 1 : undefined,
    });

  if (isLoading) return <p className="text-on-surface-variant">Đang tải đánh giá...</p>;
  if (error || !data)
    return (
      <p role="alert" className="text-error">
        Không tải được đánh giá.
      </p>
    );

  return (
    <div>
      <ul className="divide-y divide-outline-variant">
        {data.pages
          .flatMap((page) => page.reviews)
          .map((review) => (
            <li key={review.id} className="py-4 first:pt-0">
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
            </li>
          ))}
      </ul>
      {hasNextPage && (
        <button
          onClick={() => fetchNextPage()}
          disabled={isFetchingNextPage}
          className="mt-2 px-4 py-2 border border-outline-variant rounded-lg text-sm font-medium hover:bg-surface-container-low transition-colors disabled:opacity-50"
        >
          {isFetchingNextPage ? "Đang tải..." : "Xem thêm đánh giá"}
        </button>
      )}
    </div>
  );
}
