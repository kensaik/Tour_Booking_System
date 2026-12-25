from datetime import datetime, timedelta

import pytest
from tests.conftest import (
    make_booking,
    make_company,
    make_departure,
    make_guest,
    make_tour,
)

from src.constants import BookingStatus, TourStatus
from src.models.review import Review
from src.services import review_service

NOW = datetime(2027, 3, 10, 18, 0)


@pytest.fixture(autouse=True)
def _fixed_time(monkeypatch):
    monkeypatch.setattr(review_service, "vietnam_now", lambda: NOW)


def _trip(tour=None, guest=None, status=BookingStatus.CONFIRMED, end=NOW):
    tour = tour or make_tour(make_company())
    guest = guest or make_guest(full_name="Nguyễn Văn An")
    departure = make_departure(tour, start_date=end - timedelta(days=2), end_date=end)
    return tour, guest, make_booking(guest, departure, booking_status=status)


def _url(booking):
    return f"/api/guest/bookings/{booking.id}/review"


@pytest.mark.parametrize("status", [BookingStatus.CONFIRMED, BookingStatus.COMPLETED])
def test_guest_reviews_a_finished_trip(client, auth_client, status):
    tour, guest, booking = _trip(status=status)
    cli = auth_client(guest)
    detail = cli.get(f"/api/guest/bookings/{booking.id}").get_json()["booking"]
    assert detail["can_review"] is True
    assert detail["review"] is None

    resp = cli.put(_url(booking), json={"rating": 4, "comment": "  Rất vui  "})
    assert resp.status_code == 200

    detail = cli.get(f"/api/guest/bookings/{booking.id}").get_json()["booking"]
    assert detail["review"]["rating"] == 4
    assert detail["review"]["comment"] == "Rất vui"

    review = client.get(f"/api/public/tours/{tour.id}/reviews").get_json()["reviews"][0]
    assert review["guest_name"] == "An N."
    assert review["comment"] == "Rất vui"
    assert set(review) == {
        "id",
        "rating",
        "comment",
        "created_at",
        "reply",
        "guest_name",
    }


@pytest.mark.parametrize(
    ("status", "end"),
    [
        (BookingStatus.CONFIRMED, NOW + timedelta(minutes=1)),
        (BookingStatus.COMPLETED, NOW + timedelta(days=1)),
        (BookingStatus.PENDING, NOW - timedelta(days=1)),
        (BookingStatus.CANCELLED, NOW - timedelta(days=1)),
    ],
)
def test_trip_must_be_accepted_and_over(client, auth_client, status, end):
    _, guest, booking = _trip(status=status, end=end)
    cli = auth_client(guest)
    detail = cli.get(f"/api/guest/bookings/{booking.id}").get_json()["booking"]
    assert detail["can_review"] is False
    assert cli.put(_url(booking), json={"rating": 5}).status_code == 400
    assert Review.query.count() == 0


def test_only_the_guest_who_booked_can_review(client, auth_client):
    tour, _, booking = _trip()
    body = {"rating": 5}
    assert auth_client(make_guest()).put(_url(booking), json=body).status_code == 404
    company = tour.company.user
    assert auth_client(company).put(_url(booking), json=body).status_code == 403
    assert client.put(_url(booking), json=body).status_code == 401
    assert Review.query.count() == 0


def test_saving_again_edits_the_same_review(client, auth_client):
    tour, guest, booking = _trip()
    cli = auth_client(guest)
    cli.put(_url(booking), json={"rating": 2, "comment": "Tệ"})
    cli.put(_url(booking), json={"rating": 5})
    data = client.get(f"/api/public/tours/{tour.id}/reviews").get_json()
    assert [(r["rating"], r["comment"]) for r in data["reviews"]] == [(5, "")]


@pytest.mark.parametrize(
    "body",
    [
        {},
        [],
        {"rating": 0},
        {"rating": 6},
        {"rating": 4.5},
        {"rating": "5 sao"},
        {"rating": 5, "comment": "a" * 1001},
        {"rating": 5, "comment": None},
    ],
)
def test_invalid_reviews_are_refused(client, auth_client, body):
    _, guest, booking = _trip()
    assert auth_client(guest).put(_url(booking), json=body).status_code == 400
    assert Review.query.count() == 0


def test_tours_show_their_real_rating(client, auth_client):
    tour = make_tour(make_company())
    unrated = make_tour(make_company())
    for rating in (5, 4, 4):
        _, guest, booking = _trip(tour=tour)
        auth_client(guest).put(_url(booking), json={"rating": rating})

    listed = client.get("/api/public/tours").get_json()["tours"]
    found = {t["id"]: (t["rating_average"], t["review_count"]) for t in listed}
    assert found == {tour.id: (4.3, 3), unrated.id: (None, 0)}

    detail = client.get(f"/api/public/tours/{tour.id}").get_json()["tour"]
    assert (detail["rating_average"], detail["review_count"]) == (4.3, 3)


def test_reviews_come_newest_first_in_pages(client, auth_client):
    tour = make_tour(make_company())
    for rating in (1, 2, 3):
        _, guest, booking = _trip(tour=tour)
        auth_client(guest).put(_url(booking), json={"rating": rating})

    url = f"/api/public/tours/{tour.id}/reviews?page_size=2&page="
    first, second = client.get(url + "1").get_json(), client.get(url + "2").get_json()
    assert [r["rating"] for r in first["reviews"]] == [3, 2]
    assert [r["rating"] for r in second["reviews"]] == [1]
    assert first["pagination"]["total_pages"] == 2
    assert client.get(url + "0").status_code == 400


def test_reviews_of_a_hidden_tour_are_not_public(client):
    tour = make_tour(make_company(), status=TourStatus.DRAFT)
    assert client.get(f"/api/public/tours/{tour.id}/reviews").status_code == 404
