import os
from datetime import timedelta

from dotenv import load_dotenv

load_dotenv()

# Sample values from .env.example. Left as they are, they mean "not filled in yet".
_SAMPLE_VALUES = {
    "your-cloud-name",
    "your-api-key",
    "your-api-secret",
    "your-email@gmail.com",
    "your-16-char-app-password",
}


def _env(name, default=None):
    value = os.environ.get(name, "").strip()
    return default if not value or value in _SAMPLE_VALUES else value


def _env_flag(name, default):
    return _env(name, default).lower() == "true"


class Config:
    SECRET_KEY = os.environ.get("SECRET_KEY")
    SQLALCHEMY_DATABASE_URI = os.environ.get("DATABASE_URL")
    SQLALCHEMY_TRACK_MODIFICATIONS = False
    JWT_SECRET_KEY = os.environ.get("JWT_SECRET_KEY")
    JWT_ACCESS_TOKEN_EXPIRES = timedelta(hours=5)

    CLOUDINARY_CLOUD_NAME = _env("CLOUDINARY_CLOUD_NAME")
    CLOUDINARY_API_KEY = _env("CLOUDINARY_API_KEY")
    CLOUDINARY_API_SECRET = _env("CLOUDINARY_API_SECRET")
    CLOUDINARY_ENABLED = _env_flag("CLOUDINARY_ENABLED", "true")

    EMAIL_HOST = _env("EMAIL_HOST", "smtp.gmail.com")
    EMAIL_PORT = int(_env("EMAIL_PORT", "587"))
    EMAIL_HOST_USER = _env("EMAIL_HOST_USER")
    EMAIL_HOST_PASSWORD = _env("EMAIL_HOST_PASSWORD")
    EMAIL_USE_TLS = _env_flag("EMAIL_USE_TLS", "true")
    EMAIL_FROM = _env("EMAIL_FROM")

    # Google shows app passwords in groups of four, and the copied gaps can be
    # non-breaking spaces, which smtplib cannot send.
    if EMAIL_HOST == "smtp.gmail.com" and EMAIL_HOST_PASSWORD:
        EMAIL_HOST_PASSWORD = "".join(EMAIL_HOST_PASSWORD.split())
