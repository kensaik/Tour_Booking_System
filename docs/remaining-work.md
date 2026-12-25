# TourGo còn thiếu gì

Rà soát ngày 25/12/2026, trên code của main cộng với PR 19 và 20. Cách làm: mở mọi trang bằng Chrome với bốn vai trò (chưa đăng nhập, khách, công ty, admin) ở cỡ máy tính và điện thoại, đọc code, và build thử bản chính thức.

Không trang nào trắng hay báo lỗi JavaScript, không ảnh nào hỏng, không có liên kết chết. Những gì còn thiếu nằm ở dưới, xếp theo thứ tự nên làm.

## A. Cần xong trước khi đưa vào portfolio

| # | Việc | Hiện trạng |
| --- | --- | --- |
| A1 | Đưa web lên mạng, có địa chỉ để người khác mở | Chưa có. Các bước nằm trong `docs/setup-keys.md` (PR 21) |
| A2 | Dữ liệu mẫu đẹp | Chỉ có 1 tour, không ảnh, mô tả là "Tour Đà Lạt 3 ngày description". Trang chủ trông trống. Cần khoảng 8–12 tour có ảnh được phép dùng, lịch trình và vài điểm đến |
| A3 | Ảnh lưu trên Cloudinary | Ảnh điểm đến gửi lên luôn lỗi vì phần đầu của dữ liệu ảnh bị cắt mất, rồi web lưu cả ảnh vào database; cột này trong MySQL chỉ chứa khoảng 64 KB nên ảnh lớn hơn sẽ không lưu được. Ảnh tour lưu trên ổ đĩa máy chủ, mất khi hosting khởi động lại |
| A4 | Email đặt tour gửi thật | `EMAIL_*` chưa được dùng, web chỉ in thư ra màn hình. Mẫu thư còn "Hotline: 1900 xxxx" và `support@tourgo.com` là thông tin giả, phải sửa trước khi bật |
| A5 | Thanh toán VNPAY sandbox | Chưa có. Nút thanh toán chỉ đánh dấu đơn là đã trả, và giao diện có ghi rõ là thử |
| A6 | README cho người xem portfolio | Còn danh sách nhóm môn học, ảnh chụp từ tháng 5 (có cả mã QR VNPAY đã bị gỡ), video "đang cập nhật". Nên có: địa chỉ web, ảnh mới, phần bạn tự làm, sơ đồ hệ thống. Repo trên GitHub cũng chưa có mô tả, liên kết và giấy phép |
| A7 | Chatbot | Chưa có. Không bắt buộc, có thể làm sau cùng |

## B. Cần xong trước khi cho khách thật dùng

### Tiền và đơn hàng

| # | Việc | Hiện trạng |
| --- | --- | --- |
| B1 | Công ty hủy được đơn đã xác nhận | Giao diện chỉ có nút hủy ở đơn chờ xác nhận. Máy chủ đã hỗ trợ và đã tính hoàn tiền |
| B2 | Hoàn tiền tự động | Công ty tự chuyển tiền rồi bấm "Tôi đã hoàn tiền". Web chưa kiểm tra được và khách chưa có cách báo là chưa nhận |
| B3 | Đơn chưa trả tiền tự hết hạn | Đơn không trả tiền vẫn giữ chỗ mãi, tới khi có người hủy |
| B4 | Đánh dấu chuyến đã hoàn thành | Không có nút, và doanh thu chỉ tính đơn đã xác nhận nên đơn "hoàn thành" sẽ bị bỏ ra ngoài |
| B5 | Doanh thu trên trang công ty | Đơn mới đặt cọc đang được cộng đủ giá, khác cách tính của trang admin |
| B6 | Tiền hoa hồng | Có lưu tỷ lệ từng công ty, nhưng chưa tính số tiền phải thu hay phải trả |
| B7 | Giờ khởi hành | Vài chỗ so giờ khởi hành với giờ UTC, lệch 7 tiếng so với Việt Nam, nên tour vừa chạy vẫn có thể đặt được trong vài giờ |

### Tài khoản và bảo mật

| # | Việc | Hiện trạng |
| --- | --- | --- |
| B8 | Quên mật khẩu, xác minh email | Chưa có. Cần A4 trước |
| B9 | Tạo admin đầu tiên | Chưa có lệnh riêng; tạm dùng lệnh trong `docs/setup-keys.md` |
| B10 | Tài khoản mẫu | Mật khẩu của tài khoản mẫu, kể cả admin, công khai trong README. Không được có các tài khoản này trên web thật; nếu cần cho nhà tuyển dụng thử thì chỉ đưa tài khoản khách và công ty |
| B11 | Chặn trang theo vai trò | Khách mở `/admin` hay `/company` vẫn thấy khung trang với số 0. Dữ liệu không lộ vì máy chủ trả lỗi 403 |
| B12 | Cập nhật thư viện | `npm audit` báo 5 lỗ hổng (4 mức cao, trong đó có React Router). Nhiều lỗi chỉ ảnh hưởng chế độ chạy trên máy chủ mà TourGo không dùng, nhưng vẫn nên cập nhật. Thư viện Python chưa được quét lỗ hổng |
| B13 | Giới hạn nguồn gọi API | Đang cho mọi trang web gọi API (CORS mở hoàn toàn) |
| B14 | Giới hạn số lần đăng nhập | Đếm trong bộ nhớ, và tính theo IP kết nối trực tiếp. Sau hosting có proxy, mọi khách có thể bị tính chung một IP; cần cấu hình và thử lại khi lên mạng |

### Vận hành

| # | Việc | Hiện trạng |
| --- | --- | --- |
| B15 | Docker | **Chưa chạy thử lần nào**, máy hiện không có Docker. Đọc file thì thấy: `docker-entrypoint.sh` không được gọi, nên bảng không tự tạo khi khởi động; script này cũng dùng tên máy chủ khác với `docker-compose.yml`; thiếu `.dockerignore`; cả hai phần đều chạy ở chế độ lập trình |
| B16 | Cập nhật cấu trúc database | Các bản Alembic đã cũ, thiếu nhiều bảng. Hiện phải chạy `db.create_all()`, lệnh này không sửa được bảng đã có |
| B17 | Ghi lỗi | Backend dùng `print()` ở 25 chỗ, chưa có nơi xem lỗi khi chạy thật |
| B18 | Sao lưu database | Chưa có |
| B19 | Điều khoản và chính sách bảo mật | Nội dung là bản nháp. Bạn cần đọc lại, và hỏi người am hiểu luật trước khi thu tiền thật |

## C. Nên có

- C1. Bảng ở trang admin "Quản lý Công ty" tràn ngang trên điện thoại (rộng hơn màn hình 572 px).
- C2. Danh sách tour tải hết một lần, chưa chia trang.
- C3. Công ty chưa có số điện thoại, địa chỉ, giấy phép lữ hành trong hồ sơ; khách không có cách liên hệ công ty.
- C4. Mọi trang dùng chung một tiêu đề, không có mô tả và ảnh khi chia sẻ; biểu tượng web vẫn trỏ tới file mặc định của Vite, và file đó không có trong repo.
- C5. File JavaScript nặng 558 KB (151 KB khi nén), có thể tách theo trang.
- C6. Repo chứa 122 file tự sinh (báo cáo coverage, kết quả test, kết quả đo hiệu năng), có file tới 17 MB. Nên bỏ ra và thêm vào `.gitignore`.
- C7. Trong `backend/src/static/uploads` có một ảnh ai đó tải lên khi thử. Kiểm tra xem có được phép công khai không.
- C8. Đánh giá: công ty chưa báo cáo được bài xấu cho admin, admin ẩn bài không ghi lý do.

## Thứ tự gợi ý

1. A3 và A4: sửa nhỏ, để khóa bạn đăng ký dùng được.
2. B1, B10, B11: sửa nhỏ, người xem thử dễ gặp.
3. A2, A1, A6: có địa chỉ web, dữ liệu đẹp và README mới là đưa vào portfolio được.
4. A5, rồi B3: thanh toán sandbox cần địa chỉ web thật để nhận kết quả.
5. Phần B còn lại trước khi có khách thật.
