import pytest
from tests.conftest import make_admin, make_guest

from src.models.contact import ContactMessage

VALID = {
    "name": " Lan ",
    "email": "lan@test.local.vn",
    "message": "Tour còn chỗ không?",
}


def test_guest_message_reaches_admin(client, app, auth_client):
    assert client.post("/api/public/contact", json=VALID).status_code == 201

    messages = (
        auth_client(make_admin())
        .get("/api/admin/contact-messages")
        .get_json()["messages"]
    )
    assert len(messages) == 1
    assert messages[0]["name"] == "Lan"
    assert messages[0]["message"] == VALID["message"]
    assert messages[0]["is_handled"] is False


@pytest.mark.parametrize(
    "change",
    [
        {"name": "   "},
        {"email": "not-an-email"},
        {"message": ""},
        {"message": "x" * 2001},
        {"message": None},
    ],
)
def test_invalid_message_is_rejected(client, app, change):
    resp = client.post("/api/public/contact", json={**VALID, **change})
    assert resp.status_code == 400
    assert ContactMessage.query.count() == 0


def test_non_object_body_is_rejected(client, app):
    assert client.post("/api/public/contact", json=["x"]).status_code == 400


def test_sender_cannot_set_status(client, app):
    client.post("/api/public/contact", json={**VALID, "is_handled": True, "id": 99})
    saved = ContactMessage.query.one()
    assert saved.is_handled is False
    assert saved.id != 99


def test_admin_marks_message_handled(client, app, auth_client):
    client.post("/api/public/contact", json=VALID)
    admin = auth_client(make_admin())
    message_id = ContactMessage.query.one().id

    resp = admin.put(
        f"/api/admin/contact-messages/{message_id}", json={"is_handled": True}
    )
    assert resp.status_code == 200
    assert resp.get_json()["contact_message"]["is_handled"] is True

    def ids(flag):
        url = f"/api/admin/contact-messages?is_handled={flag}"
        return [m["id"] for m in admin.get(url).get_json()["messages"]]

    assert ids("true") == [message_id]
    assert ids("false") == []


def test_admin_update_validates_input(client, app, auth_client):
    admin = auth_client(make_admin())
    url = "/api/admin/contact-messages/1"
    assert admin.put(url, json={"is_handled": "yes"}).status_code == 400
    assert admin.put(url, json={"is_handled": True}).status_code == 404
    bad_filter = "/api/admin/contact-messages?is_handled=maybe"
    assert admin.get(bad_filter).status_code == 400


def test_messages_are_admin_only(client, app, auth_client):
    guest = auth_client(make_guest())
    assert client.get("/api/admin/contact-messages").status_code == 401
    assert guest.get("/api/admin/contact-messages").status_code == 403
    resp = guest.put("/api/admin/contact-messages/1", json={"is_handled": True})
    assert resp.status_code == 403
