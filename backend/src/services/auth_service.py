from src.constants import UserRole
from src.extensions import db
from src.models.user import CompanyProfile, GuestProfile, User
from src.utils.auth import check_password, hash_password

# bcrypt only looks at the first 72 bytes.
MAX_PASSWORD_BYTES = 72


class AuthService:
    @staticmethod
    def register_user(data):
        email = data.get("email")
        password = data.get("password")
        role = data.get("role", UserRole.GUEST).upper()

        if not email or not password:
            return {"error": "Email and password are required", "status": 400}

        if User.query.filter_by(email=email).first():
            return {"error": "Email is already registered", "status": 400}

        if role not in [UserRole.COMPANY, UserRole.GUEST]:
            return {"error": "Invalid role. Must be COMPANY or GUEST", "status": 400}

        new_user = User(email=email, password_hash=hash_password(password), role=role)
        db.session.add(new_user)
        db.session.flush()

        if role == UserRole.COMPANY:
            company_name = data.get("company_name")
            if not company_name:
                db.session.rollback()
                return {
                    "error": "Company name is required for COMPANY role",
                    "status": 400,
                }

            profile = CompanyProfile(
                user_id=new_user.id,
                company_name=company_name,
                description=data.get("description", ""),
            )
            db.session.add(profile)
        else:
            full_name = data.get("full_name")
            if not full_name:
                db.session.rollback()
                return {"error": "Full name is required for GUEST role", "status": 400}

            profile = GuestProfile(
                user_id=new_user.id,
                full_name=full_name,
                phone_number=data.get("phone_number"),
            )
            db.session.add(profile)

        db.session.commit()
        return {"user": new_user, "status": 201}

    @staticmethod
    def change_password(user, data):
        data = data if isinstance(data, dict) else {}
        current = data.get("current_password")
        new = data.get("new_password")
        if not isinstance(current, str) or not check_password(
            current, user.password_hash
        ):
            return {"error": "Mật khẩu hiện tại không đúng", "status": 400}
        if (
            not isinstance(new, str)
            or len(new) < 8
            or not any(c.isupper() for c in new)
            or not any(c.isdigit() for c in new)
        ):
            return {
                "error": "Mật khẩu mới cần ít nhất 8 ký tự, 1 chữ hoa và 1 số",
                "status": 400,
            }
        if len(new.encode("utf-8")) > MAX_PASSWORD_BYTES:
            return {"error": "Mật khẩu mới quá dài", "status": 400}

        user.password_hash = hash_password(new)
        db.session.commit()
        return {"status": 200}

    @staticmethod
    def login_user(email, password):
        user = User.query.filter_by(email=email).first()

        if not user or not check_password(password, user.password_hash):
            return {"error": "Invalid email or password", "status": 401}

        if not user.is_active:
            return {"error": "Account is deactivated", "status": 403}

        if user.role == UserRole.COMPANY and not user.company_profile.is_approved:
            return {
                "error": "Account pending approval. Please wait for administrator to approve your company.",
                "status": 403,
            }

        return {"user": user, "status": 200}
