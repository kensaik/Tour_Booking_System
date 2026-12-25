# Đăng ký dịch vụ và điền khóa

Kiểm tra lần cuối: 25/12/2026. Gói miễn phí và giao diện các trang có thể đổi, hãy xem lại trên trang chính thức trước khi trả tiền.

## Điền khóa xong đã chạy chưa?

| Dịch vụ | Điền khóa xong | Còn phải làm trong code |
| --- | --- | --- |
| Database, khóa bí mật của web | Chạy | Không |
| Cloudinary | **Chưa** | Ảnh điểm đến gửi lên bị lỗi; ảnh tour chỉ lưu trên máy chủ, không qua Cloudinary |
| Email | **Chưa** | Web chưa đọc các biến `EMAIL_*` khi gửi thư đặt tour, chỉ in ra màn hình |
| VNPAY | **Chưa** | Chưa có code, nút thanh toán hiện chỉ là thử |
| Chatbot | **Chưa** | Chưa có code |

Cứ đăng ký trước được. Riêng VNPAY nên đợi có địa chỉ web thật, vì form đăng ký hỏi địa chỉ này.

## Quy tắc giữ khóa

- Chạy trên máy: chép `backend/.env.example` thành `backend/.env` rồi điền vào đó. File `.env` đã được git bỏ qua.
- Chạy trên hosting: điền ở mục Environment của hosting, không tải file `.env` lên.
- Không gửi khóa vào chat, ảnh chụp màn hình, issue hay PR. Lỡ lộ thì vào trang dịch vụ xóa khóa cũ và tạo khóa mới.
- Mọi khóa đều nằm ở backend. Không đặt khóa ở frontend, vì ai mở web cũng đọc được.

## 1. Khóa bí mật của web (bắt buộc)

Chạy lệnh này hai lần, mỗi biến dùng một kết quả khác nhau:

```bash
python -c "import secrets; print(secrets.token_hex(32))"
```

| Biến | Giá trị |
| --- | --- |
| `SECRET_KEY` | Kết quả lần 1 |
| `JWT_SECRET_KEY` | Kết quả lần 2. Đổi khóa này thì mọi người phải đăng nhập lại |

## 2. VNPAY sandbox

1. Mở <https://sandbox.vnpayment.vn/devreg/>.
2. Điền tên web, địa chỉ web, email và IPN URL. IPN URL là địa chỉ công khai để máy chủ VNPAY báo kết quả thanh toán, nên không dùng `localhost` được. Đường dẫn này chưa có trong web; dự kiến là `https://<địa-chỉ-web>/api/payments/vnpay/ipn`.
3. VNPAY gửi thông tin kết nối về email. Lấy mã website và chuỗi bí mật.

| Biến (dự kiến, code chưa đọc) | Giá trị |
| --- | --- |
| `VNPAY_TMN_CODE` | `vnp_TmnCode` trong email |
| `VNPAY_HASH_SECRET` | `vnp_HashSecret` trong email |
| `VNPAY_PAYMENT_URL` | `https://sandbox.vnpayment.vn/paymentv2/vpcpay.html` |
| `VNPAY_RETURN_URL` | Trang khách quay về sau khi trả tiền, trên địa chỉ web của bạn |

Thẻ thử có sẵn tại <https://sandbox.vnpayment.vn/apis/vnpay-demo/>. Sandbox không thu tiền thật; muốn thu tiền thật phải ký hợp đồng với VNPAY và nhận bộ mã khác.

Tài liệu kết nối: <https://sandbox.vnpayment.vn/apis/docs/thanh-toan-pay/pay.html>.

## 3. Email

Chọn một trong hai. Nếu backend chạy trên Render gói miễn phí thì chọn Brevo, vì [Render chặn cổng 25, 465 và 587](https://render.com/docs/free) ở gói này.

### Cách A: Gmail

1. Nên tạo một Gmail riêng cho web.
2. Bật Xác minh 2 bước trong tài khoản Google đó.
3. Mở <https://myaccount.google.com/apppasswords>, tạo mật khẩu ứng dụng gồm 16 ký tự. Đổi mật khẩu Google thì mật khẩu ứng dụng bị hủy, phải tạo lại ([hướng dẫn của Google](https://support.google.com/accounts/answer/185833)).

| Biến | Giá trị |
| --- | --- |
| `EMAIL_HOST` | `smtp.gmail.com` |
| `EMAIL_PORT` | `587` |
| `EMAIL_USE_TLS` | `true` |
| `EMAIL_HOST_USER` | Địa chỉ Gmail |
| `EMAIL_HOST_PASSWORD` | Mật khẩu ứng dụng, không phải mật khẩu Gmail |

### Cách B: Brevo

1. Đăng ký tại <https://www.brevo.com/free-smtp-server> (gói miễn phí 300 thư mỗi ngày).
2. Thêm và xác minh địa chỉ người gửi trong tài khoản Brevo.
3. Mở <https://app.brevo.com/settings/keys/smtp>, tạo SMTP key. Đây không phải API key.

| Biến | Giá trị |
| --- | --- |
| `EMAIL_HOST` | `smtp-relay.brevo.com` (đối chiếu với trang SMTP ở bước 3) |
| `EMAIL_PORT` | `2525` |
| `EMAIL_USE_TLS` | `true` |
| `EMAIL_HOST_USER` | Tên đăng nhập SMTP ở bước 3 |
| `EMAIL_HOST_PASSWORD` | SMTP key |

Với Brevo, tên đăng nhập có thể khác địa chỉ người gửi, nên khi nối email vào web cần thêm biến `EMAIL_FROM` (dự kiến, code chưa đọc).

## 4. Cloudinary

1. Đăng ký tại <https://cloudinary.com/users/register_free>.
2. Mở <https://console.cloudinary.com/app/settings/api-keys> để lấy ba giá trị dưới đây.

| Biến | Giá trị |
| --- | --- |
| `CLOUDINARY_CLOUD_NAME` | Cloud name |
| `CLOUDINARY_API_KEY` | API key |
| `CLOUDINARY_API_SECRET` | API secret |
| `CLOUDINARY_ENABLED` | `true`. Để `false` thì web không dùng Cloudinary |

## 5. Chatbot (Claude API)

1. Đăng nhập <https://platform.claude.com/>.
2. Mở <https://platform.claude.com/keys/api-keys>, bấm **Create key**. Nếu trang gợi ý cách kết nối khác, bấm **Somewhere else**. Đặt tên, chọn thời hạn và workspace.
3. Chép khóa ngay, trang chỉ hiện đầy đủ một lần ([hướng dẫn chính thức](https://platform.claude.com/docs/en/get-api-key)).

| Biến (dự kiến, code chưa đọc) | Giá trị |
| --- | --- |
| `ANTHROPIC_API_KEY` | Khóa vừa tạo |

API tính tiền theo lượng dùng. Trước khi mở chatbot cho khách, hãy đặt giới hạn chi tiêu trong Console.

## 6. Hosting

Cách rẻ nhất để làm portfolio: web và backend ở Render, database ở TiDB Cloud (tương thích MySQL). Cách này **chưa được chạy thử** với TourGo; lần đầu có thể phải sửa thêm.

Giới hạn cần biết:

- [Render miễn phí](https://render.com/docs/free) cho backend ngủ sau 15 phút không có người vào, lần mở lại mất khoảng một phút. File lưu trên máy chủ bị xóa mỗi lần ngủ hoặc cập nhật, nên **ảnh tour công ty tải lên sẽ mất** cho tới khi chuyển sang Cloudinary. Render ghi rõ không nên dùng gói này để chạy thật.
- [TiDB Cloud Starter](https://docs.pingcap.com/tidbcloud/select-cluster-tier) miễn phí 5 GiB mỗi instance, không cần thẻ. Vượt mức thì không kết nối mới được cho tới tháng sau.

### Bước 1: Database

1. Đăng ký tại <https://tidbcloud.com/>, tạo một Starter instance loại MySQL-compatible, rồi tạo database tên `tour_booking`.
2. Bấm **Connect** để lấy host, user và mật khẩu.
3. Ghép thành `DATABASE_URL`. Mật khẩu có ký tự đặc biệt như `@`, `/`, `#` thì phải mã hóa kiểu URL.

```text
mysql+pymysql://USER:MAT_KHAU@HOST:4000/tour_booking?ssl_ca=/etc/ssl/certs/ca-certificates.crt
```

Chỉ thêm `ssl_ca`. Nếu thêm cả `ssl_verify_cert` và `ssl_verify_identity` như một số hướng dẫn, thư viện đang dùng lại bỏ qua việc kiểm tra tên máy chủ.

### Bước 2: Tạo bảng và tài khoản admin đầu tiên

Render miễn phí không có cửa sổ lệnh, nên chạy từ máy của bạn, trong thư mục `backend` đã cài thư viện. Tạm sửa `backend/.env`: `DATABASE_URL` trỏ tới database trên mạng, và thêm `BCRYPT_ROUNDS=12` để mật khẩu admin được mã hóa đủ mạnh (mặc định khi chạy trên máy là mức yếu, chỉ hợp để thử). Trên Windows, thay phần sau `ssl_ca=` bằng đường dẫn do lệnh `python -m certifi` in ra, đổi `\` thành `/`.

Tạo bảng:

```bash
python -c "from src import create_app; from src.extensions import db; app=create_app(); ctx=app.app_context(); ctx.push(); db.create_all()"
```

Tạo admin (lệnh sẽ hỏi email và mật khẩu, mật khẩu không hiện khi gõ):

```bash
python -c "from getpass import getpass; from src import create_app; from src.extensions import db; from src.models.user import User; from src.utils.auth import hash_password; app=create_app(); ctx=app.app_context(); ctx.push(); db.session.add(User(email=input('Email: '), password_hash=hash_password(getpass('Mat khau: ')), role='ADMIN')); db.session.commit(); print('Da tao admin')"
```

Không chạy `python -m database.seed` trên database thật: lệnh đó tạo tài khoản có mật khẩu đã công khai trong README. Xong thì trả `backend/.env` về như cũ.

### Bước 3: Backend trên Render

Đăng ký tại <https://dashboard.render.com/register>, tạo **Web Service** từ repo GitHub:

| Mục | Giá trị |
| --- | --- |
| Language | Python 3 |
| Root Directory | `backend` |
| Build Command | `pip install -r requirements.txt gunicorn` |
| Start Command | `gunicorn run:app --bind 0.0.0.0:$PORT --workers 1 --threads 4` |

Giữ một worker, vì bộ giới hạn số lần đăng nhập đang đếm trong bộ nhớ của từng worker.

| Biến | Giá trị |
| --- | --- |
| `PYTHON_VERSION` | Một bản 3.11 đầy đủ, ví dụ `3.11.9` |
| `FLASK_ENV` | `production` |
| `DATABASE_URL` | Chuỗi ở bước 1 |
| `SECRET_KEY`, `JWT_SECRET_KEY` | Hai khóa ở mục 1, tạo mới, không dùng lại khóa trên máy |
| `EMAIL_*`, `CLOUDINARY_*` | Như mục 3 và 4 |

Kiểm tra: mở `https://<backend>.onrender.com/api/health`.

### Bước 4: Frontend trên Render

Tạo **Static Site** từ cùng repo:

| Mục | Giá trị |
| --- | --- |
| Root Directory | `frontend` |
| Build Command | `npm ci && npm run build` |
| Publish Directory | `dist` |

Trong mục **Redirects/Rewrites**, thêm ba dòng theo đúng thứ tự, đều chọn **Rewrite** ([tài liệu](https://render.com/docs/redirects-rewrites)):

| Source | Destination |
| --- | --- |
| `/api/*` | `https://<backend>.onrender.com/api/*` |
| `/static/*` | `https://<backend>.onrender.com/static/*` |
| `/*` | `/index.html` |

Frontend không cần biến môi trường nào. `API_PROXY_TARGET` chỉ dùng khi chạy `npm run dev`.

Thử lại đủ các bước đăng ký, đăng nhập, đặt tour và hủy đơn trên địa chỉ mới trước khi đưa cho người khác xem.
