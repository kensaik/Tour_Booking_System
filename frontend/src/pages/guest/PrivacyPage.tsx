import TextPage from "@/components/ui/TextPage";

const SECTIONS = [
  {
    heading: "Thông tin được lưu",
    paragraphs: [
      "Tài khoản: email, họ tên hoặc tên công ty, số điện thoại và mật khẩu đã mã hóa một chiều.",
      "Đơn đặt tour: tour, ngày đi, số khách, thông tin liên hệ và ghi chú bạn nhập.",
      "Tin nhắn liên hệ: họ tên, email và nội dung bạn gửi.",
      "Đánh giá tour: số sao và nhận xét bạn viết.",
    ],
  },
  {
    heading: "Ai xem được",
    paragraphs: [
      "Công ty tổ chức tour xem được thông tin liên hệ và ghi chú trong các đơn đặt tour của họ.",
      "Quản trị viên TourGo xem được danh sách tài khoản và tin nhắn liên hệ.",
      "Thư về đơn đặt tour được gửi qua một dịch vụ email bên ngoài, nên dịch vụ đó xử lý địa chỉ email và nội dung thư.",
      'Đánh giá tour hiện công khai, kèm tên viết gọn của bạn (ví dụ "An N.").',
    ],
  },
  {
    heading: "Trên trình duyệt của bạn",
    paragraphs: [
      "TourGo lưu mã đăng nhập trên trình duyệt để bạn không phải đăng nhập lại. Mã này bị xóa khi bạn đăng xuất.",
      "Một số ảnh minh họa được tải từ dịch vụ bên ngoài như Unsplash và Cloudinary.",
    ],
  },
  {
    heading: "Xóa thông tin",
    paragraphs: ["Muốn xem lại hoặc xóa thông tin của mình, hãy gửi yêu cầu ở trang Liên hệ."],
  },
];

export default function PrivacyPage() {
  return <TextPage title="Chính sách bảo mật" sections={SECTIONS} />;
}
