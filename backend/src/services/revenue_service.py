from src.constants import BookingStatus
from src.extensions import db
from src.models.booking import Booking, BookingCancellation, Payment
from src.models.tour import Departure, Tour


def get_revenue(company_id=None):
    """Payments on confirmed bookings, plus the fees kept from cancelled ones."""
    payments = (
        db.session.query(db.func.sum(Payment.amount))
        .join(Booking, Payment.booking_id == Booking.id)
        .filter(
            Booking.booking_status == BookingStatus.CONFIRMED,
            Payment.status == "SUCCESS",
        )
    )
    fees = db.session.query(db.func.sum(BookingCancellation.fee_amount)).join(
        Booking, BookingCancellation.booking_id == Booking.id
    )
    if company_id is not None:
        payments, fees = (
            query.join(Departure, Booking.departure_id == Departure.id)
            .join(Tour, Departure.tour_id == Tour.id)
            .filter(Tour.company_id == company_id)
            for query in (payments, fees)
        )
    return float((payments.scalar() or 0) + (fees.scalar() or 0))
