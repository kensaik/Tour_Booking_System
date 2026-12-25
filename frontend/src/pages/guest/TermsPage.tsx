import TextPage from "@/components/ui/TextPage";
import { CANCELLATION_FEES } from "@/lib/cancellation";

const SECTIONS = [
  {
    heading: "TourGo làm gì",
    paragraphs: [
      "TourGo là nơi các công ty du lịch đăng tour và khách đặt chỗ. Công ty phải được quản trị viên duyệt trước khi mở bán.",
      "Công ty đăng tour chịu trách nhiệm về nội dung, lịch trình và việc tổ chức tour.",
    ],
  },
  {
    heading: "Bản chạy thử",
    paragraphs: [
      "TourGo đang chạy thử và chưa nối với cổng thanh toán. Bước thanh toán chỉ đánh dấu đơn là đã trả, không có khoản tiền nào được thu. Vui lòng không chuyển khoản cho ai.",
    ],
  },
  {
    heading: "Đặt và hủy tour",
    paragraphs: [
      "Khi đặt tour, bạn cần nhập đúng họ tên, email và số điện thoại để công ty liên hệ.",
      "Bạn tự hủy đơn được trong trang chi tiết đơn, trước giờ khởi hành. Đơn chưa thanh toán được hủy miễn phí. Đơn đã thanh toán chịu phí theo số ngày còn lại trước ngày đi, tính trên tổng tiền tour:",
      ...CANCELLATION_FEES.map((tier) => `${tier.when}: ${tier.percent}%.`),
      "Phí hủy không vượt quá số tiền bạn đã trả. Bạn thấy số tiền được hoàn trước khi xác nhận hủy. Công ty tổ chức tour chịu trách nhiệm hoàn khoản này cho bạn.",
      "Nếu công ty hủy đơn, bạn không mất phí và được hoàn toàn bộ số tiền đã trả.",
    ],
  },
  {
    heading: "Tài khoản",
    paragraphs: [
      "Bạn tự giữ mật khẩu của mình. Quản trị viên có thể khóa tài khoản đăng thông tin sai hoặc gây hại cho người khác.",
    ],
  },
  {
    heading: "Đánh giá tour",
    paragraphs: [
      "Công ty tổ chức tour có thể trả lời công khai đánh giá của bạn. Quản trị viên có thể ẩn đánh giá spam, xúc phạm hoặc không liên quan đến chuyến đi.",
    ],
  },
];

export default function TermsPage() {
  return <TextPage title="Điều khoản sử dụng" sections={SECTIONS} />;
}
