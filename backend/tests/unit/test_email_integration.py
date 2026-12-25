"""Tests for src.integrations.email."""

from unittest.mock import MagicMock, patch

import pytest
from database import seed

from src.integrations import email as email_mod


@pytest.fixture
def configured_app(app):
    app.config["EMAIL_HOST"] = "smtp.test.local"
    app.config["EMAIL_HOST_USER"] = "u@test.local"
    app.config["EMAIL_HOST_PASSWORD"] = "secret"
    app.config["EMAIL_PORT"] = 587
    app.config["EMAIL_USE_TLS"] = True
    return app


def test_send_email_returns_false_when_unconfigured(app):
    with app.app_context():
        # No EMAIL_* config set
        assert email_mod.send_email("a@b.c", "subj", "body") is False


def test_send_email_success(configured_app):
    fake_server = MagicMock()
    fake_server.__enter__.return_value = fake_server
    with (
        configured_app.app_context(),
        patch("src.integrations.email.smtplib.SMTP", return_value=fake_server) as smtp,
    ):
        ok = email_mod.send_email("to@x.y", "Hi", "body", html_body="<p>body</p>")
    assert ok is True
    smtp.assert_called_once()
    fake_server.starttls.assert_called_once()
    fake_server.login.assert_called_once_with("u@test.local", "secret")
    fake_server.sendmail.assert_called_once()


def test_send_email_no_tls(configured_app):
    configured_app.config["EMAIL_USE_TLS"] = False
    fake_server = MagicMock()
    fake_server.__enter__.return_value = fake_server
    with (
        configured_app.app_context(),
        patch("src.integrations.email.smtplib.SMTP", return_value=fake_server),
    ):
        ok = email_mod.send_email("to@x.y", "Hi", "body")
    assert ok is True
    fake_server.starttls.assert_not_called()


def test_send_email_smtp_error_returns_false(configured_app):
    with (
        configured_app.app_context(),
        patch("src.integrations.email.smtplib.SMTP", side_effect=RuntimeError("boom")),
    ):
        assert email_mod.send_email("to@x.y", "s", "b") is False


def test_send_email_uses_email_from_as_sender(configured_app):
    configured_app.config["EMAIL_FROM"] = "hello@tourgo.test"
    server = MagicMock()
    server.__enter__.return_value = server
    with patch("src.integrations.email.smtplib.SMTP", return_value=server):
        assert email_mod.send_email("to@x.y", "Hi", "body") is True
    server.login.assert_called_once_with("u@test.local", "secret")
    sender, recipients, message = server.sendmail.call_args.args
    assert sender == "hello@tourgo.test"
    assert recipients == ["to@x.y"]
    assert "From: TourGo <hello@tourgo.test>" in message


def test_send_email_port_465_uses_ssl_from_the_start(configured_app):
    configured_app.config["EMAIL_PORT"] = 465
    server = MagicMock()
    server.__enter__.return_value = server
    with patch("src.integrations.email.smtplib.SMTP_SSL", return_value=server) as ssl:
        assert email_mod.send_email("to@x.y", "Hi", "body") is True
    ssl.assert_called_once()
    server.starttls.assert_not_called()


def test_demo_accounts_never_get_email(configured_app):
    seeded = {
        seed.ADMIN_EMAIL,
        seed.COMPANY_APPROVED_EMAIL,
        seed.COMPANY_PENDING_EMAIL,
        seed.GUEST_EMAIL,
    }
    with patch("src.integrations.email.smtplib.SMTP") as smtp:
        for address in seeded:
            assert email_mod.send_email(address, "s", "b") is False
    smtp.assert_not_called()


def test_send_booking_confirmation_invokes_send_email(configured_app, monkeypatch):
    captured = {}

    def fake_send(to, subject, body, html_body=None):
        captured.update(to=to, subject=subject, body=body, html_body=html_body)
        return True

    monkeypatch.setattr(email_mod, "send_email", fake_send)
    ok = email_mod.send_booking_confirmation(
        "guest@x.y",
        {
            "booking_id": 42,
            "guest_name": "Ann",
            "tour_name": "Halong",
            "departure_date": "2026-06-01",
            "guests_count": 2,
            "total_price": 1500000,
        },
    )
    assert ok is True
    assert captured["to"] == "guest@x.y"
    assert "42" in captured["subject"]
    assert "Halong" in captured["body"]
    assert "Halong" in captured["html_body"]


def test_send_booking_cancellation_invokes_send_email(configured_app, monkeypatch):
    monkeypatch.setattr(email_mod, "send_email", lambda *a, **kw: True)
    ok = email_mod.send_booking_cancellation(
        "guest@x.y",
        {
            "booking_id": 7,
            "guest_name": "Bob",
            "tour_name": "Sapa",
            "departure_date": "2026-07-01",
        },
    )
    assert ok is True
