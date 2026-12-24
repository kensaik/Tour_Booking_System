from flask import Blueprint, jsonify, request
from marshmallow import ValidationError

from src.serializers.contact_schema import ContactMessageSchema
from src.serializers.review_schema import PublicReviewSchema
from src.serializers.tour_schema import DestinationSchema, TourSchema
from src.services.contact_service import ContactService
from src.services.public_service import PublicService
from src.services.review_service import ReviewService
from src.utils.rate_limit import limiter

public_bp = Blueprint("public", __name__, url_prefix="/api/public")


@public_bp.route("/destinations", methods=["GET"])
def get_destinations():
    destinations = PublicService.get_all_destinations()
    return jsonify(destinations=DestinationSchema(many=True).dump(destinations)), 200


@public_bp.route("/tours", methods=["GET"])
@limiter.limit("60/minute")
def get_tours():
    destination_id = request.args.get("destination_id")
    keyword = request.args.get("keyword")
    start_date = request.args.get("date")
    min_guests = request.args.get("guests")

    tours = PublicService.search_active_tours(
        destination_id=destination_id,
        keyword=keyword,
        start_date=start_date,
        min_guests=min_guests,
    )

    tour_schema = TourSchema(many=True, exclude=("itineraries", "departures"))
    return jsonify(tours=tour_schema.dump(ReviewService.attach_ratings(tours))), 200


@public_bp.route("/tours/<int:id>", methods=["GET"])
def get_tour_detail(id):
    tour = PublicService.get_tour_detail(id)
    if not tour:
        return jsonify(error="Not Found", message="Tour not found or not active"), 404

    ReviewService.attach_ratings([tour])
    return jsonify(tour=TourSchema().dump(tour)), 200


@public_bp.route("/tours/<int:id>/reviews", methods=["GET"])
def get_tour_reviews(id):
    if not PublicService.get_tour_detail(id):
        return jsonify(error="Not Found", message="Tour not found or not active"), 404
    try:
        result = ReviewService.list_for_tour(
            id, request.args, PublicReviewSchema(many=True).dump
        )
    except ValueError as exc:
        return jsonify(error="Bad Request", message=str(exc)), 400
    return jsonify(result), 200


@public_bp.route("/contact", methods=["POST"])
@limiter.limit("5/minute")
def send_contact_message():
    try:
        data = ContactMessageSchema().load(request.get_json())
    except ValidationError:
        return jsonify(
            error="Bad Request",
            message="Vui lòng nhập họ tên, email hợp lệ và nội dung (tối đa 2000 ký tự)",
        ), 400

    ContactService.create_message(data)
    return jsonify(message="Contact message received"), 201
