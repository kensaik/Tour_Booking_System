from datetime import datetime, timedelta

import pytest
from tests.conftest import (
    make_admin,
    make_booking,
    make_company,
    make_departure,
    make_guest,
    make_payment,
    make_tour,
)

from src.constants import BookingStatus, PaymentStatus
from src.extensions import db
from src.services import cancellation_service
from src.services.cancellation_service import CANCELLATION_FEES

NOW = datetime(2027, 3, 1, 22, 30)


@pytest.fixture(autouse=True)
def _fixed_time(monkeypatch):
    monkeypatch.setattr(cancellation_service, "vietnam_now", lambda: NOW)


def _booking(days=20, paid=2_000_000, status=BookingStatus.CONFIRMED, start=None):
    """A 2,000,000đ booking for 2 of 10 seats, `days` calendar days ahead."""
    company = make_company()
    guest = make_guest()
    start = start or datetime(2027, 3, 1, 6, 0) + timedelta(days=days)
    departure = make_departure(
        make_tour(company, price=1_000_000), start_date=start, available_seats=8
    )
    payment_status = {0: PaymentStatus.UNPAID, 2_000_000: PaymentStatus.FULLY_PAID}
    booking = make_booking(
        guest,
        departure,
        num_people=2,
        booking_status=status,
        payment_status=payment_status.get(paid, PaymentStatus.DEPOSIT_PAID),
    )
    if paid:
        make_payment(booking, amount=paid)
    return company, guest, departure, booking


def _url(booking):
    return f"/api/guest/bookings/{booking.id}/cancellation"


@pytest.mark.parametrize(
    ("days", "percent", "refund"),
    [
        (60, 10, 1_800_000),
        (15, 10, 1_800_000),
        (14, 50, 1_000_000),
        (8, 50, 1_000_000),
        (7, 70, 600_000),
        (6, 70, 600_000),
        (5, 100, 0),
        (1, 100, 0),
    ],
)
def test_fee_follows_calendar_days_before_departure(
    client, auth_client, days, percent, refund
):
    _, guest, _, booking = _booking(days=days)
    quote = auth_client(guest).get(_url(booking)).get_json()["quote"]
    assert quote["can_cancel"] is True
    assert quote["days_before"] == days
    assert quote["fee_percent"] == percent
    assert quote["refund_amount"] == refund
    assert quote["fee_amount"] == 2_000_000 - refund


def test_cancel_returns_seats_and_records_the_agreed_amounts(client, auth_client):
    company, guest, departure, booking = _booking(days=10)
    resp = auth_client(guest).post(_url(booking), json={"refund_amount": 1_000_000})
    assert resp.status_code == 200

    data = resp.get_json()["booking"]
    assert data["booking_status"] == BookingStatus.CANCELLED
    assert data["payment_status"] == PaymentStatus.FULLY_PAID
    assert data["cancellation"]["fee_amount"] == 1_000_000
    assert data["cancellation"]["refund_status"] == "PENDING"
    db.session.refresh(departure)
    assert departure.available_seats == 10

    listed = auth_client(company).get("/api/company/bookings").get_json()["bookings"]
    assert listed[0]["cancellation"]["refund_amount"] == 1_000_000


def test_second_cancel_does_not_return_seats_twice(client, auth_client):
    _, guest, departure, booking = _booking(days=20)
    cli = auth_client(guest)
    body = {"refund_amount": 1_800_000}
    assert cli.post(_url(booking), json=body).status_code == 200
    assert cli.post(_url(booking), json=body).status_code == 400
    db.session.refresh(departure)
    assert departure.available_seats == 10


@pytest.mark.parametrize("days", [20, 1])
def test_unpaid_booking_is_free_to_cancel(client, auth_client, days):
    _, guest, _, booking = _booking(days=days, paid=0)
    resp = auth_client(guest).post(_url(booking), json={"refund_amount": 0})
    assert resp.status_code == 200
    cancellation = resp.get_json()["booking"]["cancellation"]
    assert cancellation["fee_amount"] == 0
    assert cancellation["refund_status"] == "NOT_REQUIRED"


@pytest.mark.parametrize(("days", "refund"), [(20, 400_000), (10, 0)])
def test_deposit_covers_the_fee_and_nothing_more(client, auth_client, days, refund):
    _, guest, _, booking = _booking(days=days, paid=600_000)
    quote = auth_client(guest).get(_url(booking)).get_json()["quote"]
    assert quote["refund_amount"] == refund
    assert quote["fee_amount"] == 600_000 - refund


def test_changed_refund_must_be_seen_before_cancelling(client, auth_client):
    _, guest, departure, booking = _booking(days=14)
    # The guest saw the price for 15 days, then midnight passed.
    resp = auth_client(guest).post(_url(booking), json={"refund_amount": 1_800_000})
    assert resp.status_code == 409
    assert resp.get_json()["quote"]["refund_amount"] == 1_000_000
    db.session.refresh(booking)
    db.session.refresh(departure)
    assert booking.booking_status == BookingStatus.CONFIRMED
    assert departure.available_seats == 8


@pytest.mark.parametrize(
    "body", [{}, {"refund_amount": "0"}, {"refund_amount": True}, []]
)
def test_cancel_requires_the_refund_amount(client, auth_client, body):
    _, guest, _, booking = _booking(paid=0)
    assert auth_client(guest).post(_url(booking), json=body).status_code == 400
    db.session.refresh(booking)
    assert booking.booking_status == BookingStatus.CONFIRMED


@pytest.mark.parametrize(
    "kwargs",
    [
        {"start": NOW},
        {"start": NOW - timedelta(days=1)},
        {"status": BookingStatus.COMPLETED},
        {"status": BookingStatus.CANCELLED},
    ],
)
def test_started_or_closed_bookings_cannot_be_cancelled(client, auth_client, kwargs):
    _, guest, departure, booking = _booking(paid=0, **kwargs)
    cli = auth_client(guest)
    assert cli.get(_url(booking)).get_json()["quote"]["can_cancel"] is False
    assert cli.post(_url(booking), json={"refund_amount": 0}).status_code == 400
    db.session.refresh(departure)
    assert departure.available_seats == 8


def test_only_the_owner_can_cancel(client, auth_client):
    company, _, _, booking = _booking(paid=0)
    other = auth_client(make_guest())
    assert other.get(_url(booking)).status_code == 404
    assert other.post(_url(booking), json={"refund_amount": 0}).status_code == 404
    assert auth_client(company).get(_url(booking)).status_code == 403
    assert client.get(_url(booking)).status_code == 401


def test_company_marks_refund_once(client, auth_client):
    company, guest, _, booking = _booking(days=20)
    url = f"/api/company/bookings/{booking.id}/refund"
    cli = auth_client(company)
    assert cli.put(url).status_code == 400  # not cancelled yet

    auth_client(guest).post(_url(booking), json={"refund_amount": 1_800_000})
    assert auth_client(make_company()).put(url).status_code == 404
    assert auth_client(guest).put(url).status_code == 403

    data = cli.put(url).get_json()["booking"]
    assert data["payment_status"] == PaymentStatus.REFUNDED
    assert data["cancellation"]["refund_status"] == "REFUNDED"
    assert data["cancellation"]["refunded_at"]
    assert cli.put(url).status_code == 400


def test_nothing_to_refund_cannot_be_marked(client, auth_client):
    company, guest, _, booking = _booking(days=3)
    auth_client(guest).post(_url(booking), json={"refund_amount": 0})
    resp = auth_client(company).put(f"/api/company/bookings/{booking.id}/refund")
    assert resp.status_code == 400


def test_company_cannot_reopen_a_booking_the_guest_cancelled(client, auth_client):
    company, guest, departure, booking = _booking(paid=0)
    auth_client(guest).post(_url(booking), json={"refund_amount": 0})
    resp = auth_client(company).put(
        f"/api/company/bookings/{booking.id}/status",
        json={"booking_status": BookingStatus.CONFIRMED},
    )
    assert resp.status_code == 400
    db.session.refresh(departure)
    assert departure.available_seats == 10


def test_cancelled_booking_cannot_be_paid(client, auth_client):
    _, guest, _, booking = _booking(paid=0)
    cli = auth_client(guest)
    cli.post(_url(booking), json={"refund_amount": 0})
    resp = cli.post(
        "/api/guest/payments",
        json={
            "booking_id": booking.id,
            "amount": 2_000_000,
            "payment_method": "vnpay",
        },
    )
    assert resp.status_code == 400


def _company_sets(auth_client, company, booking, status):
    return auth_client(company).put(
        f"/api/company/bookings/{booking.id}/status", json={"booking_status": status}
    )


@pytest.mark.parametrize("status", [BookingStatus.PENDING, BookingStatus.CONFIRMED])
@pytest.mark.parametrize(("days", "paid"), [(20, 2_000_000), (1, 600_000)])
def test_company_cancelling_a_paid_booking_owes_everything_back(
    client, auth_client, days, paid, status
):
    company, guest, departure, booking = _booking(days=days, paid=paid, status=status)
    resp = _company_sets(auth_client, company, booking, BookingStatus.CANCELLED)
    assert resp.status_code == 200
    db.session.refresh(departure)
    assert departure.available_seats == 10

    url = f"/api/guest/bookings/{booking.id}"
    cancellation = auth_client(guest).get(url).get_json()["booking"]["cancellation"]
    assert cancellation["cancelled_by"] == "COMPANY"
    assert cancellation["fee_amount"] == 0
    assert cancellation["refund_amount"] == paid
    assert cancellation["refund_status"] == "PENDING"

    refund_url = f"/api/company/bookings/{booking.id}/refund"
    assert auth_client(company).put(refund_url).status_code == 200
    data = auth_client(guest).get(url).get_json()["booking"]
    assert data["payment_status"] == PaymentStatus.REFUNDED
    assert data["cancellation"]["refund_status"] == "REFUNDED"
    assert auth_client(company).put(refund_url).status_code == 400


def test_company_cancelling_twice_records_one_refund(client, auth_client):
    company, _, departure, booking = _booking()
    for _ in range(2):
        resp = _company_sets(auth_client, company, booking, BookingStatus.CANCELLED)
        assert resp.status_code == 200
    db.session.refresh(departure)
    assert departure.available_seats == 10
    assert booking.cancellation.refund_amount == 2_000_000


def test_company_cannot_reopen_a_booking_it_must_refund(client, auth_client):
    company, _, departure, booking = _booking()
    _company_sets(auth_client, company, booking, BookingStatus.CANCELLED)
    resp = _company_sets(auth_client, company, booking, BookingStatus.CONFIRMED)
    assert resp.status_code == 400
    assert "hoàn tiền" in resp.get_json()["message"]
    db.session.refresh(departure)
    assert departure.available_seats == 10


def test_company_can_still_reopen_an_unpaid_booking(client, auth_client):
    company, _, departure, booking = _booking(paid=0)
    _company_sets(auth_client, company, booking, BookingStatus.CANCELLED)
    assert booking.cancellation is None
    resp = _company_sets(auth_client, company, booking, BookingStatus.CONFIRMED)
    assert resp.status_code == 200
    db.session.refresh(departure)
    assert departure.available_seats == 8


def test_who_cancelled_is_told_apart_by_the_fee(client, auth_client):
    assert all(percent > 0 for _, percent in CANCELLATION_FEES)
    for paid in (0, 600_000):
        _, guest, _, booking = _booking(days=20, paid=paid)
        refund = 400_000 if paid else 0
        auth_client(guest).post(_url(booking), json={"refund_amount": refund})
        assert booking.cancellation.cancelled_by == "GUEST"


def test_kept_fees_count_as_revenue(client, auth_client):
    company, guest, _, booking = _booking(days=10)
    profile = company.company_profile
    assert profile.total_revenue == 2_000_000
    auth_client(guest).post(_url(booking), json={"refund_amount": 1_000_000})
    assert profile.total_revenue == 1_000_000
    auth_client(company).put(f"/api/company/bookings/{booking.id}/refund")
    assert profile.total_revenue == 1_000_000

    other, _, _, other_booking = _booking()
    _company_sets(auth_client, other, other_booking, BookingStatus.CANCELLED)
    assert other.company_profile.total_revenue == 0

    stats = auth_client(make_admin()).get("/api/admin/stats").get_json()
    assert stats["total_revenue"] == 1_000_000
