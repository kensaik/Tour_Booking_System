from datetime import datetime

from src.constants import BookingStatus, PaymentStatus, RefundStatus, UserRole
from src.extensions import db


class Booking(db.Model):
    __tablename__ = "bookings"

    id = db.Column(db.Integer, primary_key=True)
    guest_id = db.Column(db.Integer, db.ForeignKey("guest_profiles.id"), nullable=False)
    departure_id = db.Column(db.Integer, db.ForeignKey("departures.id"), nullable=False)

    num_people = db.Column(db.Integer, nullable=False, default=1)
    total_price = db.Column(db.Float, nullable=False)

    payment_status = db.Column(db.String(20), default=PaymentStatus.UNPAID)
    booking_status = db.Column(db.String(20), default=BookingStatus.PENDING)

    contact_name = db.Column(db.String(150), nullable=True)
    contact_email = db.Column(db.String(120), nullable=True)
    contact_phone = db.Column(db.String(20), nullable=True)
    notes = db.Column(db.Text, nullable=True)

    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(
        db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow
    )

    payments = db.relationship(
        "Payment", backref="booking", lazy="dynamic", cascade="all, delete-orphan"
    )
    cancellation = db.relationship(
        "BookingCancellation",
        backref="booking",
        uselist=False,
        cascade="all, delete-orphan",
    )

    def __repr__(self):
        return f"<Booking {self.id} for Departure {self.departure_id}>"


class Payment(db.Model):
    __tablename__ = "payments"

    id = db.Column(db.Integer, primary_key=True)
    booking_id = db.Column(db.Integer, db.ForeignKey("bookings.id"), nullable=False)
    amount = db.Column(db.Float, nullable=False)
    payment_method = db.Column(db.String(50), nullable=False)
    status = db.Column(db.String(20), default="SUCCESS")
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    def __repr__(self):
        return f"<Payment {self.id} for Booking {self.booking_id}>"


class BookingCancellation(db.Model):
    """What a cancelled booking owes the guest, whoever cancelled it."""

    __tablename__ = "booking_cancellations"

    id = db.Column(db.Integer, primary_key=True)
    booking_id = db.Column(
        db.Integer, db.ForeignKey("bookings.id"), unique=True, nullable=False
    )
    paid_amount = db.Column(db.Float, nullable=False)
    fee_percent = db.Column(db.Integer, nullable=False)
    fee_amount = db.Column(db.Float, nullable=False)
    refund_amount = db.Column(db.Float, nullable=False)
    refund_status = db.Column(
        db.String(20), nullable=False, default=RefundStatus.PENDING
    )
    cancelled_at = db.Column(db.DateTime, nullable=False, default=datetime.utcnow)
    refunded_at = db.Column(db.DateTime, nullable=True)

    @property
    def cancelled_by(self):
        """Guests always owe a fee on a paid booking; companies refund it all."""
        if self.paid_amount > 0 and self.fee_percent == 0:
            return UserRole.COMPANY
        return UserRole.GUEST

    def __repr__(self):
        return f"<BookingCancellation for Booking {self.booking_id}>"
