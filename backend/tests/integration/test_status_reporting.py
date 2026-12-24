"""Statistics must count records using the status values the app stores."""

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

from src.constants import BookingStatus, PaymentStatus, TourStatus
from src.extensions import db


def test_stats_count_active_tours_pending_bookings_and_revenue(client, auth_client):
    company = make_company()
    guest = make_guest()
    tour = make_tour(company, price=1_000_000)
    make_tour(company, status=TourStatus.DRAFT)
    departure = make_departure(tour)

    confirmed = make_booking(
        guest,
        departure,
        num_people=2,
        booking_status=BookingStatus.CONFIRMED,
        payment_status=PaymentStatus.FULLY_PAID,
    )
    make_payment(confirmed)
    make_payment(make_booking(guest, departure))

    stats = auth_client(make_admin()).get("/api/admin/stats").get_json()

    assert stats["total_tours"] == 1
    assert stats["pending_bookings"] == 1
    assert stats["total_revenue"] == 2_000_000

    assert company.company_profile.tours_count == 1
    assert company.company_profile.total_revenue == 2_000_000


@pytest.mark.parametrize("sent", ["active", "ACTIVE"])
def test_published_tour_status_is_stored_in_upper_case(client, auth_client, sent):
    company = make_company()
    tour = make_tour(company, status=TourStatus.DRAFT)

    resp = auth_client(company).put(
        f"/api/company/tours/{tour.id}", json={"status": sent}
    )

    assert resp.status_code == 200
    db.session.refresh(tour)
    assert tour.status == TourStatus.ACTIVE
