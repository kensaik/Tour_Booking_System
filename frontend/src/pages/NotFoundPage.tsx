import { Link } from "react-router-dom";

export default function NotFoundPage() {
  return (
    <div className="min-h-screen pt-20 pb-16 flex items-center justify-center px-4">
      <div className="text-center">
        <p className="text-6xl font-bold text-primary mb-4">404</p>
        <h1 className="text-2xl font-bold text-on-surface mb-2">Không tìm thấy trang</h1>
        <p className="text-on-surface-variant mb-8">
          Đường dẫn này không tồn tại hoặc đã được đổi chỗ.
        </p>
        <Link
          to="/"
          className="inline-block bg-primary hover:bg-primary-container text-white font-semibold px-8 py-3 rounded-lg transition-colors"
        >
          Về trang chủ
        </Link>
      </div>
    </div>
  );
}
