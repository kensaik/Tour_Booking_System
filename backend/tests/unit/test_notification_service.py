"""Tests for src.services.notification_service.NotificationService."""

from datetime import datetime
from unittest.mock import MagicMock, patch

import pytest

from src.constants import BookingStatus, PaymentStatus
from src.services.notification_service import NotificationService


def _make_booking(payment_status=PaymentStatus.UNPAID):
    booking = MagicMock()
    booking.id = 99
    booking.contact_name = "Tester"
    booking.contact_email = "guest@x.y"
    booking.contact_phone = "0900000000"
    booking.num_people = 2
    booking.total_price = 1500000
    booking.payment_status = payment_status
    booking.departure.start_date = datetime(2026, 6, 1)
    booking.departure.tour.name = "Halong Bay"
    booking.departure.tour.company.company_name = "Co"
    return booking


def test_send_booking_confirmation_invokes_send_email():
    booking = _make_booking(payment_status=PaymentStatus.FULLY_PAID)
    with patch.object(NotificationService, "_send_email", return_value=True) as send:
        NotificationService.send_booking_confirmation(booking, "g@x.y")
    args, _ = send.call_args
    assert args[0] == "g@x.y"
    assert "#99" in args[1]
    assert "Halong Bay" in args[2]
    assert "Đã thanh toán" in args[2]


def test_payment_email_shows_paid_amount_and_says_it_is_a_trial():
    booking = _make_booking()
    booking.payments = [
        MagicMock(amount=500000, status="SUCCESS"),
        MagicMock(amount=900000, status="FAILED"),
    ]
    with patch.object(NotificationService, "_send_email", return_value=True) as send:
        NotificationService.send_payment_confirmation(booking, "g@x.y")
    html = send.call_args.args[2]
    assert "500,000 VND" in html
    assert "không có khoản tiền nào bị trừ" in html


def test_send_booking_to_company_invokes_send_email():
    booking = _make_booking()
    with patch.object(NotificationService, "_send_email", return_value=True) as send:
        NotificationService.send_booking_to_company(booking, "co@x.y")
    args, _ = send.call_args
    assert args[0] == "co@x.y"
    assert "Co" in args[2]


def test_send_booking_status_update_known_status():
    booking = _make_booking()
    with patch.object(NotificationService, "_send_email", return_value=True) as send:
        NotificationService.send_booking_status_update(booking, "g@x.y", "confirmed")
    args, _ = send.call_args
    assert "đã được xác nhận" in args[2]


def test_send_booking_status_update_unknown_status_falls_back():
    booking = _make_booking()
    with patch.object(NotificationService, "_send_email", return_value=True) as send:
        NotificationService.send_booking_status_update(booking, "g@x.y", "weird")
    args, _ = send.call_args
    assert "weird" in args[2]


@pytest.mark.parametrize(
    ("status", "text"),
    [
        (BookingStatus.CONFIRMED, "đã được xác nhận"),
        (BookingStatus.CANCELLED, "đã bị hủy"),
        (BookingStatus.COMPLETED, "đã hoàn thành"),
    ],
)
def test_send_booking_status_update_uses_stored_status_values(status, text):
    booking = _make_booking()
    with patch.object(NotificationService, "_send_email", return_value=True) as send:
        NotificationService.send_booking_status_update(booking, "g@x.y", status)
    args, _ = send.call_args
    assert text in args[2]


def test_guest_text_is_escaped_in_company_email():
    booking = _make_booking()
    booking.contact_name = "<a href='https://evil.test'>Bấm vào đây</a>"
    with patch.object(NotificationService, "_send_email") as send:
        NotificationService.send_booking_to_company(booking, "co@x.y")
    html = send.call_args.args[2]
    assert "<a href" not in html
    assert "&lt;a href" in html


def test_emails_have_no_made_up_contact_details():
    booking = _make_booking()
    with patch.object(NotificationService, "_send_email") as send:
        NotificationService.send_booking_confirmation(booking, "g@x.y")
        NotificationService.send_payment_confirmation(booking, "g@x.y")
        NotificationService.send_booking_status_update(
            booking, "g@x.y", BookingStatus.CONFIRMED
        )
    for call in send.call_args_list:
        assert "1900" not in call.args[2]
        assert "support@tourgo.com" not in call.args[2]
