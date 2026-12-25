# Bật Cloudinary và email

Điền khóa vào `backend/.env` rồi khởi động lại backend là chạy, không phải sửa code. Chưa có file này thì chép từ `backend/.env.example`. Không gửi khóa vào chat, issue hay PR.

## Cloudinary

| Biến | Điền gì |
| --- | --- |
| `CLOUDINARY_CLOUD_NAME` | Cloud name |
| `CLOUDINARY_API_KEY` | API key |
| `CLOUDINARY_API_SECRET` | API secret |
| `CLOUDINARY_ENABLED` | `true`. **File `.env` cũ có thể đang để `false`, nhớ đổi** |

Khi chưa đủ khóa, web vẫn chạy và vẫn lưu được điểm đến, tour không có ảnh mới. Riêng việc tải ảnh sẽ báo lỗi và ghi rõ biến còn thiếu. Ảnh mới không còn lưu trên máy chủ hay trong database; ảnh cũ vẫn hiện như trước.

## Email

| Biến | Gmail | Brevo |
| --- | --- | --- |
| `EMAIL_HOST` | `smtp.gmail.com` | `smtp-relay.brevo.com` |
| `EMAIL_PORT` | `587` | `2525` |
| `EMAIL_USE_TLS` | `true` | `true` |
| `EMAIL_HOST_USER` | Địa chỉ Gmail | Tên đăng nhập SMTP |
| `EMAIL_HOST_PASSWORD` | Mật khẩu ứng dụng 16 ký tự | SMTP key |
| `EMAIL_FROM` | Để trống | Địa chỉ người gửi đã xác minh |

Web gửi thư khi có đơn mới (cho khách và công ty), khi ghi nhận thanh toán thử và khi đơn đổi trạng thái. Thư được gửi nền sau khi đơn đã lưu, nên thư lỗi không làm mất đơn. Web không tự gửi lại thư lỗi; lý do nằm trong log của backend.

Web không gửi thư tới bốn tài khoản mẫu (`admin@test.com`, `abc@travel.com`, `pending@travel.com`, `a@gmail.com`), vì các địa chỉ này có thể là của người khác.

## Thử sau khi điền

1. Khởi động lại backend. Dùng Docker thì chạy `docker compose restart backend`.
2. Trong thư mục `backend`, chạy hai lệnh dưới đây. Dùng Docker thì thêm `docker compose exec backend` ở đầu lệnh.

   ```bash
   flask --app src check-cloudinary
   ```

   ```bash
   flask --app src check-email dia-chi-cua-ban@example.com
   ```

   Lệnh đầu tải một ảnh 1 pixel lên rồi xóa. Lệnh sau gửi một thư thật tới địa chỉ bạn ghi, nhớ xem cả mục Spam. Chạy được thì hiện `OK`; nếu lỗi, lý do hiện ngay trên màn hình.

3. Thử trên web:
   - Đăng nhập admin, thêm một điểm đến có ảnh. Ảnh phải nằm trong thư mục `tour_booking/destinations` trên Cloudinary.
   - Đăng ký một công ty bằng email của bạn, duyệt bằng tài khoản admin, rồi thêm tour có ảnh. Ảnh phải nằm trong `tour_booking/tours`.
   - Dùng tài khoản khách đặt tour đó, điền email liên hệ của bạn. Bạn phải nhận hai thư: một cho khách, một cho công ty. Xem cả mục Spam.

| Lỗi | Cách xử lý |
| --- | --- |
| `Invalid Signature` hoặc `Invalid api_key` | Chép lại API key và API secret |
| `535` khi gửi thư | Sai tên đăng nhập, hoặc đang dùng mật khẩu Gmail thay cho mật khẩu ứng dụng |
| `timed out` khi gửi thư | Mạng hoặc hosting chặn cổng. Thử Brevo với cổng `2525` |
| Báo thiếu biến dù đã điền | Chưa khởi động lại backend, hoặc còn giữ giá trị mẫu `your-...` |

## Test tự động

Test không cần khóa và không gửi gì ra ngoài: Cloudinary và máy chủ thư được giả lập ngay trên máy, mọi kết nối ra mạng khác đều bị chặn.

```bash
cd backend
pytest
```
