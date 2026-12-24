import { Star } from "lucide-react";

interface TourRatingProps {
  average?: number | null;
  count?: number;
}

// Shows nothing until a tour has real reviews.
export default function TourRating({ average, count }: TourRatingProps) {
  if (!average || !count) return null;
  return (
    <span className="inline-flex items-center gap-1 text-sm">
      <Star className="w-4 h-4 fill-amber-400 text-amber-400" aria-hidden />
      <span className="font-semibold text-on-surface">{average.toLocaleString("vi-VN")}</span>
      <span className="text-on-surface-variant">({count} đánh giá)</span>
    </span>
  );
}
