import pytest
from tests.conftest import make_company, make_guest

from src.extensions import db

NEW_PASSWORD = "NewPass456"


def _login(client, user, password):
    return client.post(
        "/api/auth/login", json={"email": user.email, "password": password}
    ).status_code


def test_change_password_replaces_old_one(client, app, auth_client):
    guest = make_guest(password="OldPass123")
    resp = auth_client(guest).put(
        "/api/auth/password",
        json={"current_password": "OldPass123", "new_password": NEW_PASSWORD},
    )
    assert resp.status_code == 200
    assert _login(client, guest, NEW_PASSWORD) == 200
    assert _login(client, guest, "OldPass123") == 401


@pytest.mark.parametrize(
    "body",
    [
        {"current_password": "wrong", "new_password": NEW_PASSWORD},
        {"new_password": NEW_PASSWORD},
        {"current_password": "OldPass123"},
        {"current_password": "OldPass123", "new_password": "Short1"},
        {"current_password": "OldPass123", "new_password": "alllower123"},
        {"current_password": "OldPass123", "new_password": "NoDigitsHere"},
        {"current_password": "OldPass123", "new_password": "A1" + "x" * 71},
        [],
    ],
)
def test_rejected_change_keeps_old_password(client, app, auth_client, body):
    guest = make_guest(password="OldPass123")
    resp = auth_client(guest).put("/api/auth/password", json=body)
    # 401 would make the web app sign the user out.
    assert resp.status_code == 400
    assert _login(client, guest, "OldPass123") == 200


def test_change_password_requires_login(client, app):
    assert client.put("/api/auth/password", json={}).status_code == 401


def test_company_profile_is_saved(client, app, auth_client):
    company = make_company(company_name="Tên cũ")
    cli = auth_client(company)
    resp = cli.put(
        "/api/company/profile",
        json={"company_name": " Tên mới ", "description": "Chuyên tour miền Trung"},
    )
    assert resp.status_code == 200

    user = cli.get("/api/auth/me").get_json()["user"]
    assert user["full_name"] == "Tên mới"
    assert user["company_profile"]["description"] == "Chuyên tour miền Trung"


def test_company_cannot_change_admin_only_fields(client, app, auth_client):
    company = make_company(company_name="A", commission_rate=10.0)
    auth_client(company).put(
        "/api/company/profile",
        json={"company_name": "A", "commission_rate": 0, "is_approved": False},
    )
    db.session.refresh(company.company_profile)
    assert company.company_profile.commission_rate == 10.0
    assert company.company_profile.is_approved is True


@pytest.mark.parametrize(
    "body",
    [
        {"company_name": "  "},
        {"company_name": "x" * 151},
        {"company_name": 5},
        {"company_name": "A", "description": 5},
        {},
        [],
    ],
)
def test_invalid_company_profile_is_rejected(client, app, auth_client, body):
    company = make_company(company_name="Giữ nguyên")
    resp = auth_client(company).put("/api/company/profile", json=body)
    assert resp.status_code == 400
    db.session.refresh(company.company_profile)
    assert company.company_profile.company_name == "Giữ nguyên"


def test_company_profile_requires_company(client, app, auth_client):
    resp = auth_client(make_guest()).put(
        "/api/company/profile", json={"company_name": "A"}
    )
    assert resp.status_code == 403
