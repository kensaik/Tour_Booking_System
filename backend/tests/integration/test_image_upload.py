"""Destination and tour images, sent through the real SDK to a local fake Cloudinary."""

import base64
import io

import cloudinary
import pytest
from tests.conftest import make_admin, make_company, make_destination
from tests.fake_servers import fake_cloudinary

from src.models.tour import Destination
from src.services.cloudinary_service import configure_cloudinary

PNG = b"\x89PNG\r\n\x1a\nfake image"
DATA_URI = "data:image/png;base64," + base64.b64encode(PNG).decode()
STORED_URL = "https://res.cloudinary.com/demo/image/upload/v1/photo.png"


@pytest.fixture
def server(app):
    app.config.update(
        CLOUDINARY_CLOUD_NAME="demo",
        CLOUDINARY_API_KEY="test-key",
        CLOUDINARY_API_SECRET="test-secret",
    )
    with fake_cloudinary() as running:
        configure_cloudinary(app)
        cloudinary.config(upload_prefix=f"http://127.0.0.1:{running.server_port}")
        yield running
    cloudinary.reset_config()


@pytest.fixture
def admin(auth_client):
    return auth_client(make_admin())


@pytest.fixture
def company(auth_client):
    return auth_client(make_company())


def _send_tour_image(client):
    return client.post(
        "/api/upload/image",
        data={"image": (io.BytesIO(PNG), "pic.png")},
        content_type="multipart/form-data",
    )


def test_destination_image_goes_to_cloudinary(server, admin):
    resp = admin.post(
        "/api/admin/destinations", json={"name": "Huế", "image_url": DATA_URI}
    )
    assert resp.status_code == 201
    assert resp.get_json()["destination"]["image_url"] == STORED_URL
    path, body = server.uploads[0]
    assert path == "/v1_1/demo/image/upload"
    assert DATA_URI.encode() in body
    assert b"tour_booking/destinations" in body
    assert b"test-key" in body
    assert b"test-secret" not in body


def test_tour_image_goes_to_cloudinary(server, company):
    resp = _send_tour_image(company)
    assert resp.status_code == 200
    assert resp.get_json()["url"] == STORED_URL
    _, body = server.uploads[0]
    assert PNG in body
    assert b"tour_booking/tours" in body


def test_cloudinary_error_is_reported_and_nothing_is_saved(server, admin, company):
    server.fail = True
    dest = make_destination(name="Cũ", image_url="https://example.com/old.jpg")

    created = admin.post(
        "/api/admin/destinations", json={"name": "Mới", "image_url": DATA_URI}
    )
    updated = admin.put(
        f"/api/admin/destinations/{dest.id}",
        json={"name": "Đổi tên", "image_url": DATA_URI},
    )
    for resp in (created, updated, _send_tour_image(company)):
        assert resp.status_code == 502
        assert "Cloudinary không nhận ảnh này" in resp.get_json()["message"]

    saved = Destination.query.one()
    assert (saved.name, saved.image_url) == ("Cũ", "https://example.com/old.jpg")


def test_without_keys_uploads_explain_what_is_missing(admin, company):
    created = admin.post(
        "/api/admin/destinations", json={"name": "Huế", "image_url": DATA_URI}
    )
    for resp in (created, _send_tour_image(company)):
        assert resp.status_code == 503
        assert "CLOUDINARY_API_SECRET" in resp.get_json()["message"]
    assert Destination.query.count() == 0


def test_switched_off_is_explained(app, server, company):
    app.config["CLOUDINARY_ENABLED"] = False
    resp = _send_tour_image(company)
    assert resp.status_code == 503
    assert "CLOUDINARY_ENABLED đang là false" in resp.get_json()["message"]
    assert server.uploads == []


def test_without_keys_the_rest_of_the_form_still_works(admin):
    old = make_destination(name="Sapa", image_url=DATA_URI)
    created = admin.post(
        "/api/admin/destinations", json={"name": "Huế", "image_url": ""}
    )
    renamed = admin.put(
        f"/api/admin/destinations/{old.id}",
        json={"name": "Sa Pa", "image_url": DATA_URI},
    )
    assert created.status_code == 201
    assert renamed.status_code == 200
    assert renamed.get_json()["destination"]["name"] == "Sa Pa"


def test_duplicate_name_does_not_upload(server, admin):
    make_destination(name="Huế")
    resp = admin.post(
        "/api/admin/destinations", json={"name": "Huế", "image_url": DATA_URI}
    )
    assert resp.status_code == 400
    assert server.uploads == []


def test_check_command(app, server):
    runner = app.test_cli_runner()
    assert "OK" in runner.invoke(args=["check-cloudinary"]).output
    server.fail = True
    assert runner.invoke(args=["check-cloudinary"]).exit_code == 1
