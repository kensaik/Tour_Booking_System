from datetime import datetime
from html import escape

from src.constants import BookingStatus, PaymentStatus
from src.integrations import email

CONTACT_LINE = "Cần hỗ trợ? Hãy gửi tin nhắn ở trang Liên hệ trên TourGo."


def _safe(value, fallback=""):
    """Text typed by users, made safe to place inside HTML."""
    return escape(str(value or fallback))


class NotificationService:
    @classmethod
    def _send_email(cls, to_email: str, subject: str, html_body: str):
        """Xếp thư vào hàng đợi gửi nền"""
        email.send_email_in_background(to_email, subject, html_body)

    @classmethod
    def send_booking_confirmation(cls, booking, guest_email: str):
        """Gửi email xác nhận đặt tour cho khách"""
        departure = booking.departure
        tour = departure.tour

        subject = f"Xác nhận đặt tour #{booking.id} - TourGo"

        html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: linear-gradient(135deg, #667eea 0%, #764ba2 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
                .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }}
                .info-box {{ background: white; padding: 20px; border-radius: 8px; margin: 15px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }}
                .label {{ color: #666; font-size: 12px; text-transform: uppercase; }}
                .value {{ font-size: 18px; font-weight: bold; color: #333; }}
                .price {{ color: #667eea; font-size: 24px; }}
                .footer {{ text-align: center; padding: 20px; color: #999; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>TourGo</h1>
                    <p>Xác nhận đặt tour thành công!</p>
                </div>
                <div class="content">
                    <p>Xin chào <strong>{_safe(booking.contact_name, 'Quý khách')}</strong>,</p>
                    <p>Cảm ơn bạn đã đặt tour! Dưới đây là thông tin đặt tour của bạn:</p>

                    <div class="info-box">
                        <p class="label">Mã đặt tour</p>
                        <p class="value">#{booking.id}</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Tên tour</p>
                        <p class="value">{_safe(tour.name)}</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Ngày khởi hành</p>
                        <p class="value">{departure.start_date.strftime('%d/%m/%Y')}</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Số khách</p>
                        <p class="value">{booking.num_people} người</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Tổng thanh toán</p>
                        <p class="value price">{booking.total_price:,.0f} VND</p>
                    </div>

                    <p style="margin-top: 20px;">
                        <strong>Trạng thái thanh toán:</strong>
                        {"Đã thanh toán" if booking.payment_status == PaymentStatus.FULLY_PAID else "Chờ thanh toán"}
                    </p>

                    <p>Chúng tôi sẽ liên hệ với bạn sớm nhất để xác nhận thông tin chi tiết.</p>
                    <p>{CONTACT_LINE}</p>
                </div>
                <div class="footer">
                    <p>TourGo - Hệ thống đặt tour du lịch trực tuyến</p>
                    <p>© {datetime.now().year} TourGo. All rights reserved.</p>
                </div>
            </div>
        </body>
        </html>
        """

        cls._send_email(guest_email, subject, html)

    @classmethod
    def send_payment_confirmation(cls, booking, guest_email: str):
        """Gửi email xác nhận thanh toán"""
        departure = booking.departure
        tour = departure.tour
        paid = sum(p.amount for p in booking.payments if p.status == "SUCCESS")

        subject = f"Đã ghi nhận thanh toán thử - Tour #{booking.id} - TourGo"

        html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: linear-gradient(135deg, #11998e 0%, #38ef7d 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
                .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }}
                .success-icon {{ font-size: 60px; text-align: center; margin: 20px 0; }}
                .info-box {{ background: white; padding: 20px; border-radius: 8px; margin: 15px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }}
                .price {{ color: #11998e; font-size: 24px; font-weight: bold; }}
                .footer {{ text-align: center; padding: 20px; color: #999; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>TourGo</h1>
                    <p>Đã ghi nhận thanh toán thử</p>
                </div>
                <div class="content">
                    <div class="success-icon">✓</div>
                    <p>Xin chào <strong>{_safe(booking.contact_name, 'Quý khách')}</strong>,</p>
                    <p>Đơn của bạn đã được ghi nhận thanh toán thử cho tour <strong>{_safe(tour.name)}</strong>.</p>

                    <div class="info-box">
                        <p class="label">Mã đặt tour</p>
                        <p class="value">#{booking.id}</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Tổng số tiền đã ghi nhận</p>
                        <p class="price">{paid:,.0f} VND</p>
                    </div>

                    <p>TourGo đang chạy thử và chưa nối với cổng thanh toán. Đơn chỉ được đánh dấu là đã trả, không có khoản tiền nào bị trừ.</p>
                    <p>{CONTACT_LINE}</p>
                </div>
                <div class="footer">
                    <p>TourGo - Hệ thống đặt tour du lịch trực tuyến</p>
                </div>
            </div>
        </body>
        </html>
        """

        cls._send_email(guest_email, subject, html)

    @classmethod
    def send_booking_to_company(cls, booking, company_email: str):
        """Gửi email thông báo có booking mới cho công ty"""
        departure = booking.departure
        tour = departure.tour

        subject = f"[TourGo] Có đơn đặt tour mới - #{booking.id}"

        html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: linear-gradient(135deg, #f093fb 0%, #f5576c 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
                .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }}
                .info-box {{ background: white; padding: 20px; border-radius: 8px; margin: 15px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); }}
                .label {{ color: #666; font-size: 12px; text-transform: uppercase; }}
                .value {{ font-size: 16px; font-weight: bold; color: #333; }}
                .urgent {{ background: #fff3cd; padding: 15px; border-radius: 8px; border-left: 4px solid #ffc107; }}
                .footer {{ text-align: center; padding: 20px; color: #999; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>TourGo</h1>
                    <p>Đơn đặt tour mới!</p>
                </div>
                <div class="content">
                    <div class="urgent">
                        <strong>⚠️ Có đơn đặt tour mới cần xác nhận!</strong>
                    </div>

                    <p style="margin-top: 20px;">
                        Công ty <strong>{_safe(tour.company.company_name)}</strong> có đơn đặt tour mới:
                    </p>

                    <div class="info-box">
                        <p class="label">Mã đặt tour</p>
                        <p class="value">#{booking.id}</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Tour</p>
                        <p class="value">{_safe(tour.name)}</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Ngày khởi hành</p>
                        <p class="value">{departure.start_date.strftime('%d/%m/%Y')}</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Số khách</p>
                        <p class="value">{booking.num_people} người</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Tổng giá trị</p>
                        <p class="value" style="color: #f5576c; font-size: 20px;">{booking.total_price:,.0f} VND</p>
                    </div>

                    <div class="info-box">
                        <p class="label">Thông tin khách hàng</p>
                        <p><strong>Tên:</strong> {_safe(booking.contact_name)}</p>
                        <p><strong>Email:</strong> {_safe(booking.contact_email)}</p>
                        <p><strong>Điện thoại:</strong> {_safe(booking.contact_phone)}</p>
                    </div>

                    <p style="margin-top: 20px;">
                        Vui lòng đăng nhập vào hệ thống TourGo để xác nhận đơn đặt tour này.
                    </p>
                </div>
                <div class="footer">
                    <p>TourGo - Hệ thống quản lý tour du lịch</p>
                </div>
            </div>
        </body>
        </html>
        """

        cls._send_email(company_email, subject, html)

    @classmethod
    def send_booking_status_update(cls, booking, guest_email: str, new_status: str):
        """Gửi email cập nhật trạng thái booking cho khách"""
        departure = booking.departure
        tour = departure.tour

        status_text = {
            BookingStatus.CONFIRMED: "đã được xác nhận",
            BookingStatus.CANCELLED: "đã bị hủy",
            BookingStatus.COMPLETED: "đã hoàn thành",
        }.get(new_status.upper(), f"đã được cập nhật thành {new_status}")

        subject = f"Cập nhật trạng thái đặt tour #{booking.id} - TourGo"

        html = f"""
        <!DOCTYPE html>
        <html>
        <head>
            <meta charset="UTF-8">
            <style>
                body {{ font-family: Arial, sans-serif; line-height: 1.6; color: #333; }}
                .container {{ max-width: 600px; margin: 0 auto; padding: 20px; }}
                .header {{ background: linear-gradient(135deg, #4776e6 0%, #8e54e9 100%); color: white; padding: 30px; text-align: center; border-radius: 10px 10px 0 0; }}
                .content {{ background: #f9f9f9; padding: 30px; border-radius: 0 0 10px 10px; }}
                .status-box {{ background: white; padding: 20px; border-radius: 8px; margin: 15px 0; box-shadow: 0 2px 4px rgba(0,0,0,0.1); text-align: center; }}
                .status {{ font-size: 18px; font-weight: bold; color: #4776e6; }}
                .footer {{ text-align: center; padding: 20px; color: #999; font-size: 12px; }}
            </style>
        </head>
        <body>
            <div class="container">
                <div class="header">
                    <h1>TourGo</h1>
                    <p>Cập nhật trạng thái đặt tour</p>
                </div>
                <div class="content">
                    <p>Xin chào <strong>{_safe(booking.contact_name, 'Quý khách')}</strong>,</p>
                    <p>Trạng thái đặt tour <strong>#{booking.id}</strong> của bạn {status_text}.</p>

                    <div class="status-box">
                        <p class="label">Trạng thái mới</p>
                        <p class="status">{status_text.upper()}</p>
                    </div>

                    <div class="info-box" style="background: white; padding: 20px; border-radius: 8px;">
                        <p><strong>Tour:</strong> {_safe(tour.name)}</p>
                        <p><strong>Ngày khởi hành:</strong> {departure.start_date.strftime('%d/%m/%Y')}</p>
                        <p><strong>Số khách:</strong> {booking.num_people} người</p>
                    </div>

                    <p>{CONTACT_LINE}</p>
                </div>
                <div class="footer">
                    <p>TourGo - Hệ thống đặt tour du lịch trực tuyến</p>
                </div>
            </div>
        </body>
        </html>
        """

        cls._send_email(guest_email, subject, html)
