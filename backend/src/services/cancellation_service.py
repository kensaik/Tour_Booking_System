from datetime import datetime

from src.constants import BookingStatus, PaymentStatus, RefundStatus
from src.extensions import db
from src.models.booking import Booking, BookingCancellation
from src.models.tour import Departure
from src.utils.local_time import vietnam_now

# (minimum days before departure, fee as % of the tour price), longest first.
# Every fee is above 0: BookingCancellation.cancelled_by relies on it.
# The web app shows the same table: frontend/src/lib/cancellation.ts
CANCELLATION_FEES = ((15, 10), (8, 50), (6, 70), (0, 100))


def fee_percent_for(days_before):
    for min_days, percent in CANCELLATION_FEES:
        if days_before >= min_days:
            return percent
    return 100


class CancellationService:
    @staticmethod
    def _quote(booking, paid_amount):
        now = vietnam_now()
        start = booking.departure.start_date
        days_before = (start.date() - now.date()).days

        error = None
        if booking.booking_status == BookingStatus.CANCELLED:
            error = "Đơn này đã được hủy"
        elif booking.booking_status not in (
            BookingStatus.PENDING,
            BookingStatus.CONFIRMED,
        ):
            error = "Đơn đã hoàn thành nên không hủy được"
        elif start <= now:
            error = "Tour đã khởi hành nên không hủy được"

        fee_percent = fee_percent_for(days_before) if paid_amount > 0 else 0
        # A guest who only paid a deposit never owes more than that deposit.
        fee_amount = min(round(booking.total_price * fee_percent / 100), paid_amount)
        return {
            "can_cancel": error is None,
            "error": error,
            "days_before": days_before,
            "paid_amount": paid_amount,
            "fee_percent": fee_percent,
            "fee_amount": fee_amount,
            "refund_amount": round(paid_amount - fee_amount, 2),
        }

    @staticmethod
    def _locked_paid_amount(booking):
        payments = booking.payments.filter_by(status="SUCCESS").with_for_update()
        return sum(p.amount for p in payments)

    @staticmethod
    def get_quote(guest_id, booking_id):
        booking = db.session.get(Booking, booking_id)
        if not booking or booking.guest_id != guest_id:
            return None
        paid = sum(p.amount for p in booking.payments.filter_by(status="SUCCESS"))
        return CancellationService._quote(booking, paid)

    @staticmethod
    def cancel(guest_id, booking_id, expected_refund):
        if isinstance(expected_refund, bool) or not isinstance(
            expected_refund, int | float
        ):
            return {"error": "refund_amount must be a number", "status": 400}

        # Lock the booking first, so a payment or a second cancel has to wait.
        booking = db.session.get(Booking, booking_id, with_for_update=True)
        if not booking or booking.guest_id != guest_id:
            return {"error": "Booking not found or access denied", "status": 404}

        quote = CancellationService._quote(
            booking, CancellationService._locked_paid_amount(booking)
        )
        if not quote["can_cancel"]:
            db.session.rollback()
            return {"error": quote["error"], "status": 400}
        if quote["refund_amount"] != expected_refund:
            db.session.rollback()
            return {
                "error": "Số tiền hoàn vừa thay đổi. Vui lòng xem lại trước khi hủy.",
                "quote": quote,
                "status": 409,
            }

        departure = db.session.get(
            Departure, booking.departure_id, with_for_update=True
        )
        departure.available_seats += booking.num_people
        booking.booking_status = BookingStatus.CANCELLED
        booking.cancellation = BookingCancellation(
            paid_amount=quote["paid_amount"],
            fee_percent=quote["fee_percent"],
            fee_amount=quote["fee_amount"],
            refund_amount=quote["refund_amount"],
            refund_status=(
                RefundStatus.PENDING
                if quote["refund_amount"] > 0
                else RefundStatus.NOT_REQUIRED
            ),
        )
        db.session.commit()

        try:
            from src.services.notification_service import NotificationService

            if booking.contact_email:
                NotificationService.send_booking_status_update(
                    booking, booking.contact_email, BookingStatus.CANCELLED
                )
        except Exception as e:
            print(f"Cancellation notification error: {e}")

        return {"booking": booking, "status": 200}

    @staticmethod
    def record_company_cancellation(booking):
        """The company called it off, so the guest gets back all they paid.

        The caller holds the lock on the booking and commits.
        """
        paid_amount = CancellationService._locked_paid_amount(booking)
        if paid_amount > 0:
            booking.cancellation = BookingCancellation(
                paid_amount=paid_amount,
                fee_percent=0,
                fee_amount=0,
                refund_amount=paid_amount,
                refund_status=RefundStatus.PENDING,
            )

    @staticmethod
    def lock_cancellation(booking_id):
        """Locking read: a plain one can miss a cancellation committed just now."""
        return (
            BookingCancellation.query.filter_by(booking_id=booking_id)
            .with_for_update()
            .first()
        )

    @staticmethod
    def mark_refunded(company_id, booking_id):
        booking = db.session.get(Booking, booking_id, with_for_update=True)
        if not booking or booking.departure.tour.company_id != company_id:
            return {"error": "Booking not found or access denied", "status": 404}

        cancellation = CancellationService.lock_cancellation(booking.id)
        if not cancellation or cancellation.refund_status != RefundStatus.PENDING:
            db.session.rollback()
            return {"error": "Đơn này không có khoản nào chờ hoàn", "status": 400}

        cancellation.refund_status = RefundStatus.REFUNDED
        cancellation.refunded_at = datetime.utcnow()
        booking.payment_status = PaymentStatus.REFUNDED
        db.session.commit()
        return {"booking": booking, "status": 200}
