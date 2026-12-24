from marshmallow import EXCLUDE, Schema, fields, pre_load, validate


class ContactMessageSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    id = fields.Int(dump_only=True)
    name = fields.Str(required=True, validate=validate.Length(min=1, max=150))
    email = fields.Email(required=True, validate=validate.Length(max=120))
    message = fields.Str(required=True, validate=validate.Length(min=1, max=2000))
    is_handled = fields.Bool(dump_only=True)
    created_at = fields.DateTime(dump_only=True)

    @pre_load
    def strip_text(self, data, **kwargs):
        if not isinstance(data, dict):
            return data
        return {k: v.strip() if isinstance(v, str) else v for k, v in data.items()}
