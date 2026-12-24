import { ImageOff } from "lucide-react";

interface TourImageProps {
  src?: string | null;
  alt: string;
  className?: string;
}

export default function TourImage({ src, alt, className = "" }: TourImageProps) {
  if (src) return <img src={src} alt={alt} className={`object-cover bg-slate-200 ${className}`} />;

  return (
    <div
      role="img"
      aria-label={`${alt} (chưa có ảnh)`}
      className={`flex items-center justify-center bg-slate-200 text-slate-400 ${className}`}
    >
      <ImageOff className="w-8 h-8" />
    </div>
  );
}
