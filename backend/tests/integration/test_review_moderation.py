from datetime import datetime, timedelta

import pytest
from tests.conftest import (
    make_admin,
    make_booking,
    make_company,
    make_departure,
    make_guest,
    make_tour,
)

from src.constants import BookingStatus
from src.extensions import db
from src.models.review import HiddenReview, Review, ReviewReply


def _review(tour=None, rating=5, comment="Rất vui"):
    tour = tour or make_tour(make_company())
    guest = make_guest(full_name="Nguyễn Văn An")
    end = datetime.utcnow() - timedelta(days=5)
    departure = make_departure(tour, start_date=end - timedelta(days=2), end_date=end)
    booking = make_booking(guest, departure, booking_status=BookingStatus.CONFIRMED)
    review = Review(
        booking_id=booking.id, tour_id=tour.id, rating=rating, comment=comment
    )
    db.session.add(review)
    db.session.commit()
    return tour, guest, review


def _public(client, tour):
    return client.get(f"/api/public/tours/{tour.id}/reviews").get_json()["reviews"]


def _reply_url(review):
    return f"/api/company/reviews/{review.id}/reply"


def _own_review(auth_client, guest, review):
    url = f"/api/guest/bookings/{review.booking_id}"
    return auth_client(guest).get(url).get_json()["booking"]["review"]


def test_company_reply_is_public_and_can_be_edited(client, auth_client):
    tour, guest, review = _review()
    company = auth_client(tour.company.user)
    assert _public(client, tour)[0]["reply"] is None

    resp = company.put(_reply_url(review), json={"content": "  Cảm ơn bạn  "})
    assert resp.status_code == 200
    assert _public(client, tour)[0]["reply"]["content"] == "Cảm ơn bạn"
    assert _own_review(auth_client, guest, review)["reply"]["content"] == "Cảm ơn bạn"

    company.put(_reply_url(review), json={"content": "Hẹn gặp lại"})
    assert _public(client, tour)[0]["reply"]["content"] == "Hẹn gặp lại"
    assert ReviewReply.query.count() == 1


@pytest.mark.parametrize(
    "body", [{}, [], {"content": "   "}, {"content": None}, {"content": "a" * 1001}]
)
def test_invalid_replies_are_refused(client, auth_client, body):
    tour, _, review = _review()
    resp = auth_client(tour.company.user).put(_reply_url(review), json=body)
    assert resp.status_code == 400
    assert ReviewReply.query.count() == 0


def test_only_the_tour_company_can_reply(client, auth_client):
    _, guest, review = _review()
    body = {"content": "Xin chào"}
    assert (
        auth_client(make_company()).put(_reply_url(review), json=body).status_code
        == 404
    )
    assert auth_client(guest).put(_reply_url(review), json=body).status_code == 403
    assert client.put(_reply_url(review), json=body).status_code == 401
    assert ReviewReply.query.count() == 0


def test_company_lists_only_its_own_visible_reviews(client, auth_client):
    tour, _, review = _review()
    _, _, hidden = _review(tour=tour)
    _review()
    admin = auth_client(make_admin())
    admin.put(f"/api/admin/reviews/{hidden.id}", json={"is_hidden": True})

    company = auth_client(tour.company.user)
    listed = company.get("/api/company/reviews").get_json()["reviews"]
    assert [r["id"] for r in listed] == [review.id]
    assert listed[0]["tour"]["name"] == tour.name
    assert listed[0]["guest_name"] == "An N."
    assert company.get("/api/company/reviews?page=0").status_code == 400

    resp = company.put(_reply_url(hidden), json={"content": "Xin chào"})
    assert resp.status_code == 404


def test_hidden_review_leaves_the_tour_page_and_the_rating(client, auth_client):
    tour, _, _ = _review(rating=5)
    _, guest, spam = _review(tour=tour, rating=1, comment="Mua hàng tại đây")
    admin = auth_client(make_admin())
    url = f"/api/admin/reviews/{spam.id}"

    def rating():
        data = client.get(f"/api/public/tours/{tour.id}").get_json()["tour"]
        return data["rating_average"], data["review_count"]

    assert rating() == (3.0, 2)
    for _ in range(2):  # hiding twice is harmless
        resp = admin.put(url, json={"is_hidden": True})
        assert resp.status_code == 200
        assert resp.get_json()["review"]["is_hidden"] is True
    assert rating() == (5.0, 1)
    assert [r["comment"] for r in _public(client, tour)] == ["Rất vui"]
    assert _own_review(auth_client, guest, spam)["is_hidden"] is True

    # Editing does not bring it back.
    body = {"rating": 5, "comment": "Mua hàng"}
    review_url = f"/api/guest/bookings/{spam.booking_id}/review"
    assert auth_client(guest).put(review_url, json=body).status_code == 200
    assert len(_public(client, tour)) == 1

    for _ in range(2):
        assert admin.put(url, json={"is_hidden": False}).status_code == 200
    assert len(_public(client, tour)) == 2
    assert HiddenReview.query.count() == 0


def test_admin_filters_hidden_reviews(client, auth_client):
    tour, _, shown = _review()
    _, _, hidden = _review(tour=tour)
    admin = auth_client(make_admin())
    admin.put(f"/api/admin/reviews/{hidden.id}", json={"is_hidden": True})

    def ids(query=""):
        data = admin.get(f"/api/admin/reviews{query}").get_json()
        return [r["id"] for r in data["reviews"]]

    assert ids() == [hidden.id, shown.id]
    assert ids("?is_hidden=true") == [hidden.id]
    assert ids("?is_hidden=false") == [shown.id]
    assert admin.get("/api/admin/reviews?is_hidden=maybe").status_code == 400


def test_only_the_admin_can_hide(client, auth_client):
    tour, guest, review = _review()
    url = f"/api/admin/reviews/{review.id}"
    for user in (guest, tour.company.user):
        assert auth_client(user).put(url, json={"is_hidden": True}).status_code == 403
    admin = auth_client(make_admin())
    assert admin.put(url, json={"is_hidden": "yes"}).status_code == 400
    assert (
        admin.put("/api/admin/reviews/999", json={"is_hidden": True}).status_code == 404
    )
    assert len(_public(client, tour)) == 1
