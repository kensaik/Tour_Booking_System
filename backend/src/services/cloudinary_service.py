import re

import cloudinary
import cloudinary.uploader
from flask import current_app
from urllib3 import Timeout

REQUIRED_SETTINGS = (
    "CLOUDINARY_CLOUD_NAME",
    "CLOUDINARY_API_KEY",
    "CLOUDINARY_API_SECRET",
)

# The SDK opens any other string as a file path on the server.
_IMAGE_DATA_URI = re.compile(
    r"data:image/(png|jpe?g|gif|webp);base64,[A-Za-z0-9+/]+={0,2}"
)


class ImageUploadError(Exception):
    """An upload failure whose message can be shown to the user."""

    def __init__(self, message, status):
        super().__init__(message)
        self.message = message
        self.status = status


def configure_cloudinary(app):
    """Nạp khóa Cloudinary từ config của app."""
    cloudinary.config(
        cloud_name=app.config.get("CLOUDINARY_CLOUD_NAME"),
        api_key=app.config.get("CLOUDINARY_API_KEY"),
        api_secret=app.config.get("CLOUDINARY_API_SECRET"),
        secure=True,
    )


def _check_ready():
    missing = [name for name in REQUIRED_SETTINGS if not current_app.config.get(name)]
    if missing:
        reason = f"thiếu {', '.join(missing)}"
    elif not current_app.config.get("CLOUDINARY_ENABLED"):
        reason = "CLOUDINARY_ENABLED đang là false"
    else:
        return
    current_app.logger.warning("Cloudinary is not ready: %s", reason)
    raise ImageUploadError(
        f"Chưa tải được ảnh vì web chưa cấu hình Cloudinary ({reason}).", 503
    )


def upload_image(source, folder: str = "tour_booking") -> dict:
    """
    Upload ảnh lên Cloudinary.

    Args:
        source: Chuỗi data:image/...;base64,... hoặc file đang mở
        folder: Thư mục lưu trên Cloudinary

    Returns:
        dict với url, public_id của ảnh

    Raises:
        ImageUploadError: chưa cấu hình, ảnh sai định dạng hoặc Cloudinary báo lỗi
    """
    _check_ready()

    if isinstance(source, str) and not _IMAGE_DATA_URI.fullmatch(source):
        raise ImageUploadError("Ảnh phải là PNG, JPG, GIF hoặc WebP.", 400)

    try:
        result = cloudinary.uploader.upload(
            source,
            folder=folder,
            resource_type="image",
            transformation=[{"width": 1200, "height": 800, "crop": "limit"}],
            timeout=Timeout(connect=5, read=30),
        )
        return {"url": result["secure_url"], "public_id": result["public_id"]}
    except Exception as e:
        current_app.logger.error("Cloudinary upload failed: %s", e)
        raise ImageUploadError(
            "Cloudinary không nhận ảnh này. Hãy thử lại hoặc chọn ảnh khác.", 502
        ) from e


def delete_image(public_id: str) -> bool:
    """Xóa ảnh khỏi Cloudinary"""
    try:
        cloudinary.uploader.destroy(public_id)
        return True
    except Exception as e:
        current_app.logger.error("Cloudinary delete failed: %s", e)
        return False


def get_optimized_url(public_id: str, width: int = 800) -> str:
    """Lấy URL ảnh đã optimize với kích thước mong muốn"""
    return cloudinary.url(
        public_id,
        transformation=[
            {"width": width, "crop": "limit", "quality": "auto", "fetch_format": "auto"}
        ],
    )
