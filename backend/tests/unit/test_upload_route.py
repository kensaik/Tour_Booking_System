"""Tests for src.routes.upload."""

import io

import pytest
from tests.conftest import make_company, make_guest

from src.routes.upload import allowed_file


@pytest.fixture
def company_client(auth_client):
    return auth_client(make_company())


def test_allowed_file_accepts_known_extensions():
    assert allowed_file("photo.png")
    assert allowed_file("PHOTO.JPG")
    assert allowed_file("animation.gif")


def test_allowed_file_rejects_unknown_or_missing_extension():
    assert not allowed_file("noext")
    assert not allowed_file("script.exe")


def test_upload_image_requires_login(client):
    data = {"image": (io.BytesIO(b"x"), "pic.png")}
    resp = client.post(
        "/api/upload/image", data=data, content_type="multipart/form-data"
    )
    assert resp.status_code == 401


def test_upload_image_rejects_guests(auth_client):
    resp = auth_client(make_guest()).post("/api/upload/image", data={})
    assert resp.status_code == 403


def test_upload_image_no_file_part(company_client):
    resp = company_client.post("/api/upload/image", data={})
    assert resp.status_code == 400
    assert "file part" in resp.get_json()["error"].lower()


def test_upload_image_empty_filename(company_client):
    data = {"image": (io.BytesIO(b""), "")}
    resp = company_client.post(
        "/api/upload/image", data=data, content_type="multipart/form-data"
    )
    assert resp.status_code == 400


def test_upload_image_disallowed_type(company_client):
    data = {"image": (io.BytesIO(b"x"), "evil.exe")}
    resp = company_client.post(
        "/api/upload/image", data=data, content_type="multipart/form-data"
    )
    assert resp.status_code == 400
