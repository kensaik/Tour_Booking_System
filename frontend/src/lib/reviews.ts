import { useInfiniteQuery } from "@tanstack/react-query";

export interface ReviewReply {
  content: string;
  created_at: string; // UTC, without the trailing Z
}

export interface TourReview {
  id: number;
  rating: number;
  comment: string;
  guest_name: string;
  created_at: string; // UTC, without the trailing Z
  reply?: ReviewReply | null;
}

/** What the tour company and the admin see. */
export interface ManagedReview extends TourReview {
  booking_id: number;
  is_hidden: boolean;
  tour: { id: number; name: string; company_name: string };
}

interface ReviewPage<T> {
  reviews: T[];
  pagination: { page: number; total_pages: number };
}

export function useReviewPages<T extends TourReview>(
  queryKey: unknown[],
  fetchPage: (page: number) => Promise<ReviewPage<T>>,
) {
  const query = useInfiniteQuery({
    queryKey,
    queryFn: ({ pageParam }) => fetchPage(pageParam),
    initialPageParam: 1,
    getNextPageParam: ({ pagination }) =>
      pagination.page < pagination.total_pages ? pagination.page + 1 : undefined,
  });
  return { ...query, reviews: query.data?.pages.flatMap((page) => page.reviews) };
}
