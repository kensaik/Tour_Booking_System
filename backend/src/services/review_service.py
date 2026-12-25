from src.constants import BookingStatus
from src.extensions import db
from src.models.booking import Booking
from src.models.review import HiddenReview, Review, ReviewReply
from src.models.tour import Tour
from src.utils.local_time import vietnam_now
from src.utils.query_helpers import build_envelope_or_list, to_bool


class ReviewService:
    @staticmethod
    def can_review(booking):
        """The company accepted the booking and the trip is over."""
        return (
            booking.booking_status in (BookingStatus.CONFIRMED, BookingStatus.COMPLETED)
            and booking.departure.end_date <= vietnam_now()
        )

    @staticmethod
    def save_review(guest_id, booking_id, data):
        # Lock the booking so a double click cannot create two reviews.
        booking = db.session.get(Booking, booking_id, with_for_update=True)
        if not booking or booking.guest_id != guest_id:
            return {"error": "Booking not found or access denied", "status": 404}
        if not ReviewService.can_review(booking):
            db.session.rollback()
            return {
                "error": "Bạn chỉ đánh giá được sau khi chuyến đi kết thúc",
                "status": 400,
            }

        review = Review.query.filter_by(booking_id=booking.id).with_for_update().first()
        if not review:
            review = Review(booking_id=booking.id, tour_id=booking.departure.tour_id)
            db.session.add(review)
        review.rating = data["rating"]
        review.comment = data["comment"]
        db.session.commit()
        return {"review": review, "status": 200}

    @staticmethod
    def list_for_tour(tour_id, args, dump_fn):
        query = Review.query.filter(Review.tour_id == tour_id, ~Review.hidden.has())
        query = query.order_by(Review.id.desc())
        return build_envelope_or_list(query, args, "reviews", dump_fn)

    @staticmethod
    def list_for_company(company_id, args, dump_fn):
        query = Review.query.join(Tour, Review.tour_id == Tour.id).filter(
            Tour.company_id == company_id, ~Review.hidden.has()
        )
        query = query.order_by(Review.id.desc())
        return build_envelope_or_list(query, args, "reviews", dump_fn)

    @staticmethod
    def list_for_admin(args, dump_fn):
        query = Review.query
        is_hidden = to_bool(args.get("is_hidden"))
        if is_hidden is not None:
            hidden = Review.hidden.has()
            query = query.filter(hidden if is_hidden else ~hidden)
        query = query.order_by(Review.id.desc())
        return build_envelope_or_list(query, args, "reviews", dump_fn)

    @staticmethod
    def _lock_review(review_id):
        """Two requests at once must not both add a row for the same review."""
        return Review.query.filter_by(id=review_id).with_for_update().first()

    @staticmethod
    def save_reply(company_id, review_id, content):
        review = ReviewService._lock_review(review_id)
        if not review or review.is_hidden or review.tour.company_id != company_id:
            db.session.rollback()
            return {"error": "Review not found or access denied", "status": 404}
        if review.reply:
            review.reply.content = content
        else:
            review.reply = ReviewReply(content=content)
        db.session.commit()
        return {"review": review, "status": 200}

    @staticmethod
    def set_hidden(review_id, is_hidden):
        review = ReviewService._lock_review(review_id)
        if not review:
            return {"error": "Review not found", "status": 404}
        if is_hidden and not review.hidden:
            review.hidden = HiddenReview()
        elif not is_hidden:
            review.hidden = None
        db.session.commit()
        return {"review": review, "status": 200}

    @staticmethod
    def attach_ratings(tours):
        """Set rating_average and review_count on each tour with a single query."""
        rows = (
            db.session.query(
                Review.tour_id, db.func.avg(Review.rating), db.func.count(Review.id)
            )
            .filter(
                Review.tour_id.in_([tour.id for tour in tours]), ~Review.hidden.has()
            )
            .group_by(Review.tour_id)
        )
        ratings = {tour_id: (average, count) for tour_id, average, count in rows}
        for tour in tours:
            average, count = ratings.get(tour.id, (None, 0))
            tour.rating_average = round(float(average), 1) if count else None
            tour.review_count = count
        return tours
