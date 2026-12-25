"""Email integration over SMTP (Gmail, Brevo or any other provider).

Reads these settings, all documented in docs/cloudinary-email.md:
- EMAIL_HOST, EMAIL_PORT, EMAIL_USE_TLS
- EMAIL_HOST_USER, EMAIL_HOST_PASSWORD (Gmail: an app password)
- EMAIL_FROM: sender address, defaults to EMAIL_HOST_USER
"""

import smtplib
from concurrent.futures import ThreadPoolExecutor
from email.mime.multipart import MIMEMultipart
from email.mime.text import MIMEText
from email.utils import formataddr

from flask import current_app

# Accounts made by database/seed.py. Their domains belong to strangers, who must
# not receive the contact details of whoever books a demo tour.
DEMO_ADDRESSES = {
    "admin@test.com",
    "abc@travel.com",
    "pending@travel.com",
    "a@gmail.com",
}

_executor = ThreadPoolExecutor(max_workers=2, thread_name_prefix="email")


def send_email(to: str, subject: str, body: str = None, html_body: str = None) -> bool:
    """
    Send an email over SMTP and wait for the result.

    Args:
        to: Recipient email address
        subject: Email subject
        body: Optional plain text body
        html_body: Optional HTML body

    Returns:
        True if sent successfully, False otherwise (the reason is logged)
    """
    config = current_app.config
    logger = current_app.logger

    if to.strip().lower() in DEMO_ADDRESSES:
        logger.warning("Email not sent: %s is a demo account", to)
        return False

    missing = [
        name
        for name in ("EMAIL_HOST", "EMAIL_HOST_USER", "EMAIL_HOST_PASSWORD")
        if not config.get(name)
    ]
    if missing:
        logger.warning("Email not sent, missing in .env: %s", ", ".join(missing))
        return False

    host = config["EMAIL_HOST"]
    port = config.get("EMAIL_PORT", 587)
    user = config["EMAIL_HOST_USER"]
    sender = config.get("EMAIL_FROM") or user
    # Port 465 is encrypted from the first byte, the others upgrade with STARTTLS.
    implicit_tls = port == 465

    try:
        msg = MIMEMultipart("alternative")
        msg["Subject"] = subject
        msg["From"] = formataddr(("TourGo", sender))
        msg["To"] = to

        if body:
            msg.attach(MIMEText(body, "plain"))
        if html_body:
            msg.attach(MIMEText(html_body, "html"))

        smtp_class = smtplib.SMTP_SSL if implicit_tls else smtplib.SMTP
        with smtp_class(host, port, timeout=30) as server:
            server.ehlo()
            if config.get("EMAIL_USE_TLS", True) and not implicit_tls:
                server.starttls()
                server.ehlo()
            server.login(user, config["EMAIL_HOST_PASSWORD"])
            server.sendmail(sender, [to], msg.as_string())

        logger.info("Email sent to %s", to)
        return True

    except Exception as e:
        logger.error("Failed to send email to %s: %s", to, e)
        return False


def send_email_in_background(to: str, subject: str, html_body: str) -> None:
    """
    Queue an email so the web request does not wait for the mail server.

    The browser gives up after 10 seconds. A slow mail server would otherwise make
    a saved booking look like a failed one.
    """
    app = current_app._get_current_object()

    def deliver():
        with app.app_context():
            send_email(to, subject, html_body=html_body)

    _executor.submit(deliver)


def send_booking_confirmation(to: str, booking_data: dict) -> bool:
    """Send booking confirmation email."""
    subject = f"Xác nhận đặt tour #{booking_data.get('booking_id', 'N/A')}"

    body = f"""
Xin chào {booking_data.get('guest_name', 'Quý khách')},

Đơn đặt tour của bạn đã được xác nhận!

Thông tin đặt tour:
- Mã đặt tour: #{booking_data.get('booking_id')}
- Tour: {booking_data.get('tour_name')}
- Ngày khởi hành: {booking_data.get('departure_date')}
- Số khách: {booking_data.get('guests_count')}
- Tổng tiền: {booking_data.get('total_price'):,} VNĐ

Cảm ơn bạn đã tin tưởng dịch vụ của chúng tôi!

Trân trọng,
Tour Booking System
"""

    html_body = f"""
<html>
<body>
<h2>Xác nhận đặt tour</h2>
<p>Xin chào <strong>{booking_data.get('guest_name', 'Quý khách')}</strong>,</p>
<p>Đơn đặt tour của bạn đã được xác nhận!</p>

<h3>Thông tin đặt tour:</h3>
<ul>
    <li><strong>Mã đặt tour:</strong> #{booking_data.get('booking_id')}</li>
    <li><strong>Tour:</strong> {booking_data.get('tour_name')}</li>
    <li><strong>Ngày khởi hành:</strong> {booking_data.get('departure_date')}</li>
    <li><strong>Số khách:</strong> {booking_data.get('guests_count')}</li>
    <li><strong>Tổng tiền:</strong> {booking_data.get('total_price'):,} VNĐ</li>
</ul>

<p>Cảm ơn bạn đã tin tưởng dịch vụ của chúng tôi!</p>

<p>Trân trọng,<br>Tour Booking System</p>
</body>
</html>
"""
    return send_email(to, subject, body, html_body)


def send_booking_cancellation(to: str, booking_data: dict) -> bool:
    """Send booking cancellation email."""
    subject = f"Thông báo hủy đặt tour #{booking_data.get('booking_id', 'N/A')}"

    body = f"""
Xin chào {booking_data.get('guest_name', 'Quý khách')},

Đơn đặt tour #{booking_data.get('booking_id')} của bạn đã bị hủy.

Thông tin tour đã hủy:
- Tour: {booking_data.get('tour_name')}
- Ngày khởi hành: {booking_data.get('departure_date')}

Nếu bạn đã thanh toán, chúng tôi sẽ hoàn tiền trong 5-7 ngày làm việc.

Mọi thắc mắc, xin liên hệ với chúng tôi.

Trân trọng,
Tour Booking System
"""

    html_body = f"""
<html>
<body>
<h2>Thông báo hủy đặt tour</h2>
<p>Xin chào <strong>{booking_data.get('guest_name', 'Quý khách')}</strong>,</p>
<p>Đơn đặt tour <strong>#{booking_data.get('booking_id')}</strong> của bạn đã bị hủy.</p>

<h3>Thông tin tour đã hủy:</h3>
<ul>
    <li><strong>Tour:</strong> {booking_data.get('tour_name')}</li>
    <li><strong>Ngày khởi hành:</strong> {booking_data.get('departure_date')}</li>
</ul>

<p>Nếu bạn đã thanh toán, chúng tôi sẽ hoàn tiền trong 5-7 ngày làm việc.</p>

<p>Mọi thắc mắc, xin liên hệ với chúng tôi.</p>

<p>Trân trọng,<br>Tour Booking System</p>
</body>
</html>
"""
    return send_email(to, subject, body, html_body)
