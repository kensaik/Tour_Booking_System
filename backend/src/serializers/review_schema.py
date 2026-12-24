from marshmallow import EXCLUDE, Schema, fields, pre_load, validate


class ReviewSchema(Schema):
    class Meta:
        unknown = EXCLUDE

    id = fields.Int(dump_only=True)
    rating = fields.Int(
        required=True, strict=True, validate=validate.Range(min=1, max=5)
    )
    comment = fields.Str(load_default="", validate=validate.Length(max=1000))
    created_at = fields.DateTime(dump_only=True)

    @pre_load
    def strip_comment(self, data, **kwargs):
        if isinstance(data, dict) and isinstance(data.get("comment"), str):
            return {**data, "comment": data["comment"].strip()}
        return data


class PublicReviewSchema(ReviewSchema):
    guest_name = fields.Method("get_guest_name")

    def get_guest_name(self, obj):
        """Given name and family initial only: "Nguyễn Văn An" becomes "An N."."""
        words = obj.booking.guest.full_name.split()
        if not words:
            return "Khách"
        return words[0] if len(words) == 1 else f"{words[-1]} {words[0][0].upper()}."
