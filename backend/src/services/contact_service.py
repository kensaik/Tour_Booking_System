from src.extensions import db
from src.models.contact import ContactMessage
from src.utils.query_helpers import build_envelope_or_list, to_bool


class ContactService:
    @staticmethod
    def create_message(data):
        message = ContactMessage(
            name=data["name"], email=data["email"], message=data["message"]
        )
        db.session.add(message)
        db.session.commit()
        return message

    @staticmethod
    def list_messages(args, dump_fn):
        query = ContactMessage.query
        handled = args.get("is_handled")
        if handled is not None:
            query = query.filter(ContactMessage.is_handled.is_(to_bool(handled)))
        query = query.order_by(
            ContactMessage.created_at.desc(), ContactMessage.id.desc()
        )
        return build_envelope_or_list(query, args, "messages", dump_fn)

    @staticmethod
    def set_handled(message_id, is_handled):
        message = db.session.get(ContactMessage, message_id)
        if not message:
            return None
        message.is_handled = is_handled
        db.session.commit()
        return message
