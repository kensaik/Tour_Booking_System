interface LoadMoreReviewsProps {
  hasNextPage: boolean;
  isFetchingNextPage: boolean;
  fetchNextPage: () => unknown;
}

export default function LoadMoreReviews({
  hasNextPage,
  isFetchingNextPage,
  fetchNextPage,
}: LoadMoreReviewsProps) {
  if (!hasNextPage) return null;
  return (
    <button
      onClick={() => fetchNextPage()}
      disabled={isFetchingNextPage}
      className="mt-2 px-4 py-2 border border-outline-variant rounded-lg text-sm font-medium hover:bg-surface-container-low transition-colors disabled:opacity-50"
    >
      {isFetchingNextPage ? "Đang tải..." : "Xem thêm đánh giá"}
    </button>
  );
}
