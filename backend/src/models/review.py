from datetime import datetime

from src.extensions import db


class Review(db.Model):
    """A guest's review of one finished trip: at most one per booking."""

    __tablename__ = "reviews"

    id = db.Column(db.Integer, primary_key=True)
    booking_id = db.Column(
        db.Integer, db.ForeignKey("bookings.id"), unique=True, nullable=False
    )
    tour_id = db.Column(
        db.Integer, db.ForeignKey("tours.id"), nullable=False, index=True
    )
    rating = db.Column(db.Integer, nullable=False)
    comment = db.Column(db.Text, nullable=False, default="")
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)

    booking = db.relationship("Booking", backref=db.backref("review", uselist=False))

    def __repr__(self):
        return f"<Review {self.rating}/5 for Booking {self.booking_id}>"
