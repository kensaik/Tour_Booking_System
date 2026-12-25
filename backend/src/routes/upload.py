from flask import Blueprint, jsonify, request

from src.services.cloudinary_service import ImageUploadError, upload_image
from src.utils.auth import company_required

upload_bp = Blueprint("upload", __name__, url_prefix="/api/upload")

ALLOWED_EXTENSIONS = {"png", "jpg", "jpeg", "gif"}


def allowed_file(filename):
    return "." in filename and filename.rsplit(".", 1)[1].lower() in ALLOWED_EXTENSIONS


@upload_bp.route("/image", methods=["POST"])
@company_required()
def upload_tour_image():
    if "image" not in request.files:
        return jsonify(error="No file part", message="Chưa chọn ảnh."), 400

    file = request.files["image"]

    if file.filename == "":
        return jsonify(error="No selected file", message="Chưa chọn ảnh."), 400

    if not allowed_file(file.filename):
        return jsonify(
            error="File type not allowed", message="Ảnh phải là JPG, PNG hoặc GIF."
        ), 400

    try:
        result = upload_image(file, folder="tour_booking/tours")
    except ImageUploadError as e:
        return jsonify(error="Image upload failed", message=e.message), e.status

    return jsonify(url=result["url"]), 200
