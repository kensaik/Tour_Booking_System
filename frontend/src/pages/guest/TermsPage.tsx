import TextPage from "@/components/ui/TextPage";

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
      "Hiện bạn chưa tự hủy đơn trên web được. Hãy gửi yêu cầu kèm mã đặt tour ở trang Liên hệ.",
    ],
  },
  {
    heading: "Tài khoản",
    paragraphs: [
      "Bạn tự giữ mật khẩu của mình. Quản trị viên có thể khóa tài khoản đăng thông tin sai hoặc gây hại cho người khác.",
    ],
  },
];

export default function TermsPage() {
  return <TextPage title="Điều khoản sử dụng" sections={SECTIONS} />;
}
