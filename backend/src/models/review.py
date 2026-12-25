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
    tour = db.relationship("Tour")
    reply = db.relationship(
        "ReviewReply", uselist=False, lazy="joined", cascade="all, delete-orphan"
    )
    hidden = db.relationship(
        "HiddenReview", uselist=False, lazy="joined", cascade="all, delete-orphan"
    )

    @property
    def is_hidden(self):
        return self.hidden is not None

    def __repr__(self):
        return f"<Review {self.rating}/5 for Booking {self.booking_id}>"


# These two are tables of their own, not columns of "reviews", so that running
# db.create_all() again is enough to update an existing database.
class ReviewReply(db.Model):
    """The tour company's public answer: at most one per review."""

    __tablename__ = "review_replies"

    review_id = db.Column(db.Integer, db.ForeignKey("reviews.id"), primary_key=True)
    content = db.Column(db.Text, nullable=False)
    created_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)


class HiddenReview(db.Model):
    """A review the admin took down. Deleting the row shows the review again."""

    __tablename__ = "hidden_reviews"

    review_id = db.Column(db.Integer, db.ForeignKey("reviews.id"), primary_key=True)
    hidden_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
