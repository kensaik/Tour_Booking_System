"""Tests for how src.config reads the .env variables."""

import runpy

import pytest

NAMES = (
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
    "CLOUDINARY_ENABLED",
    "EMAIL_HOST",
    "EMAIL_PORT",
    "EMAIL_HOST_USER",
    "EMAIL_HOST_PASSWORD",
    "EMAIL_USE_TLS",
    "EMAIL_FROM",
)


@pytest.fixture
def load_config(monkeypatch):
    monkeypatch.setattr("dotenv.load_dotenv", lambda: None)
    for name in NAMES:
        monkeypatch.delenv(name, raising=False)

    def load(**env):
        for name, value in env.items():
            monkeypatch.setenv(name, value)
        return runpy.run_path("src/config.py")["Config"]

    return load


def test_filled_in_values_are_read(load_config):
    config = load_config(
        CLOUDINARY_CLOUD_NAME="demo",
        EMAIL_HOST="smtp-relay.brevo.com",
        EMAIL_PORT="2525",
        EMAIL_HOST_USER="login@smtp.test",
        EMAIL_HOST_PASSWORD="key with space",
        EMAIL_USE_TLS="false",
        EMAIL_FROM="hello@tourgo.test",
    )
    assert config.CLOUDINARY_CLOUD_NAME == "demo"
    assert config.EMAIL_HOST == "smtp-relay.brevo.com"
    assert config.EMAIL_PORT == 2525
    assert config.EMAIL_HOST_USER == "login@smtp.test"
    assert config.EMAIL_HOST_PASSWORD == "key with space"
    assert config.EMAIL_USE_TLS is False
    assert config.EMAIL_FROM == "hello@tourgo.test"


def test_blank_and_sample_values_count_as_not_filled_in(load_config):
    config = load_config(
        CLOUDINARY_API_KEY="your-api-key",
        CLOUDINARY_API_SECRET="",
        CLOUDINARY_ENABLED="",
        EMAIL_HOST_USER="your-email@gmail.com",
        EMAIL_HOST_PASSWORD="your-16-char-app-password",
        EMAIL_PORT="",
    )
    assert config.CLOUDINARY_API_KEY is None
    assert config.CLOUDINARY_API_SECRET is None
    assert config.CLOUDINARY_ENABLED is True
    assert config.EMAIL_HOST_USER is None
    assert config.EMAIL_HOST_PASSWORD is None
    assert config.EMAIL_PORT == 587


def test_gmail_app_password_spaces_are_removed(load_config):
    config = load_config(EMAIL_HOST_PASSWORD="abcd efgh\u00a0ijkl mnop")
    assert config.EMAIL_HOST_PASSWORD == "abcdefghijklmnop"
