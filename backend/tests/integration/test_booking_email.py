"""Booking emails, sent through real SMTP to a local fake mail server."""

import email
import time
from concurrent.futures import ThreadPoolExecutor

import pytest
from tests.conftest import make_company, make_departure, make_guest, make_tour
from tests.fake_servers import fake_smtp

from src.integrations import email as email_mod
from src.models.booking import Booking


@pytest.fixture
def server(app):
    with fake_smtp() as running:
        app.config.update(
            EMAIL_HOST="127.0.0.1",
            EMAIL_PORT=running.server_address[1],
            EMAIL_USE_TLS=False,
            EMAIL_HOST_USER="login@tourgo.test",
            EMAIL_HOST_PASSWORD="test-password",
            EMAIL_FROM="hello@tourgo.test",
        )
        yield running


def _book(auth_client):
    company = make_company(email="company@tourgo.test")
    departure = make_departure(make_tour(company, name="Hạ Long 3N2Đ"))
    return auth_client(make_guest()).post(
        f"/api/guest/departures/{departure.id}/book",
        json={
            "num_people": 2,
            "contact_name": "An",
            "contact_email": "an@tourgo.test",
            "contact_phone": "0900000000",
        },
    )


def _assert_saved(resp):
    assert resp.status_code == 201
    booking = Booking.query.one()
    assert booking.num_people == 2
    assert booking.departure.available_seats == 8


def test_booking_emails_the_guest_and_the_company(server, auth_client):
    _assert_saved(_book(auth_client))

    assert [to for to, _ in server.messages] == [
        ["an@tourgo.test"],
        ["company@tourgo.test"],
    ]
    message = email.message_from_bytes(server.messages[0][1])
    assert message["From"] == "TourGo <hello@tourgo.test>"
    html = message.get_payload()[0].get_payload(decode=True).decode()
    assert "Hạ Long 3N2Đ" in html


def test_booking_is_saved_when_login_is_refused(server, auth_client):
    server.fail = True
    _assert_saved(_book(auth_client))
    assert server.messages == []


def test_booking_is_saved_when_mail_server_is_down(app, server, auth_client):
    server.shutdown()
    server.server_close()
    _assert_saved(_book(auth_client))


def test_booking_is_saved_without_email_settings(auth_client):
    _assert_saved(_book(auth_client))


def test_booking_does_not_wait_for_a_slow_mail_server(auth_client, monkeypatch):
    sent = []

    def slow_send(to, *args, **kwargs):
        time.sleep(1)
        sent.append(to)

    monkeypatch.setattr(email_mod, "send_email", slow_send)
    with ThreadPoolExecutor(max_workers=2) as pool:
        monkeypatch.setattr(email_mod, "_executor", pool)
        _assert_saved(_book(auth_client))
        assert sent == []
    assert sorted(sent) == ["an@tourgo.test", "company@tourgo.test"]


def test_check_command(app, server):
    runner = app.test_cli_runner()
    result = runner.invoke(args=["check-email", "me@tourgo.test"])
    assert result.exit_code == 0
    assert server.messages[0][0] == ["me@tourgo.test"]
    server.fail = True
    assert runner.invoke(args=["check-email", "me@tourgo.test"]).exit_code == 1
