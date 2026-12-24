import { Star } from "lucide-react";

export default function Stars({ rating }: { rating: number }) {
  return (
    <span role="img" aria-label={`${rating} trên 5 sao`} className="inline-flex">
      {[1, 2, 3, 4, 5].map((value) => (
        <Star
          key={value}
          aria-hidden
          className={`w-4 h-4 ${value <= rating ? "fill-amber-400 text-amber-400" : "text-outline-variant"}`}
        />
      ))}
    </span>
  );
}
