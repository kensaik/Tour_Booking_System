"""Tests for src.services.cloudinary_service."""

from unittest.mock import patch

import pytest

from src.services import cloudinary_service as cs


def test_configure_cloudinary_uses_app_config(app):
    app.config["CLOUDINARY_CLOUD_NAME"] = "test-cloud"
    app.config["CLOUDINARY_API_KEY"] = "key"
    app.config["CLOUDINARY_API_SECRET"] = "secret"
    with patch("src.services.cloudinary_service.cloudinary.config") as cfg:
        cs.configure_cloudinary(app)
    cfg.assert_called_once()
    kwargs = cfg.call_args.kwargs
    assert kwargs["cloud_name"] == "test-cloud"
    assert kwargs["api_key"] == "key"
    assert kwargs["api_secret"] == "secret"
    assert kwargs["secure"] is True


def test_malformed_data_uri_is_never_opened_as_a_server_file(app):
    app.config.update(
        CLOUDINARY_CLOUD_NAME="c", CLOUDINARY_API_KEY="k", CLOUDINARY_API_SECRET="s"
    )
    with patch("src.services.cloudinary_service.cloudinary.uploader.upload") as up:
        for source in ("data:image/../../.env", "AAAA", "data:image/svg+xml;base64,AA"):
            with pytest.raises(cs.ImageUploadError) as error:
                cs.upload_image(source)
            assert error.value.status == 400
    up.assert_not_called()


def test_delete_image_success():
    with patch("src.services.cloudinary_service.cloudinary.uploader.destroy") as d:
        assert cs.delete_image("pub_id") is True
    d.assert_called_once_with("pub_id")


def test_delete_image_failure(app):
    with patch(
        "src.services.cloudinary_service.cloudinary.uploader.destroy",
        side_effect=RuntimeError("boom"),
    ):
        assert cs.delete_image("pub_id") is False


def test_get_optimized_url_invokes_cloudinary(monkeypatch):
    called = {}

    def fake_url(public_id, transformation=None):
        called["public_id"] = public_id
        called["transformation"] = transformation
        return f"https://res.cloudinary.com/{public_id}.jpg"

    monkeypatch.setattr(cs.cloudinary, "url", fake_url, raising=False)
    url = cs.get_optimized_url("pid", width=600)
    assert url == "https://res.cloudinary.com/pid.jpg"
    assert called["public_id"] == "pid"
    assert called["transformation"][0]["width"] == 600
