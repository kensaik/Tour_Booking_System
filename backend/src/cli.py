"""Commands to check the keys in .env: `flask --app src check-email <address>`."""

import click

# A 1x1 PNG.
_SAMPLE_IMAGE = (
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk"
    "+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=="
)


def register_commands(app):
    @app.cli.command("check-cloudinary")
    def check_cloudinary():
        """Tải một ảnh thử lên Cloudinary rồi xóa."""
        from src.services.cloudinary_service import (
            ImageUploadError,
            delete_image,
            upload_image,
        )

        try:
            result = upload_image(_SAMPLE_IMAGE, folder="tour_booking/check")
        except ImageUploadError as e:
            raise click.ClickException(e.message) from e
        delete_image(result["public_id"])
        click.echo("OK: Cloudinary")

    @app.cli.command("check-email")
    @click.argument("address")
    def check_email(address):
        """Gửi một thư thử tới ADDRESS."""
        from src.integrations.email import send_email

        if not send_email(address, "Thư thử từ TourGo", "Email của TourGo đã chạy."):
            raise click.ClickException("Chưa gửi được thư, xem lý do ở dòng phía trên.")
        click.echo(f"OK: email -> {address}")
