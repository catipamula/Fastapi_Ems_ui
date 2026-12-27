from datetime import datetime, timezone

from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.core.security import create_access_token, hash_password, verify_password
from app.database import get_db
from app.dependencies.deps import get_current_user
from app.models import Employee, User
from app.schemas.auth import (
    ChangePasswordRequest,
    ForgotPasswordRequest,
    ForgotPasswordResponse,
    MessageResponse,
    ResetPasswordRequest,
    TokenResponse,
    UserLogin,
    UserOut,
    UserRegister,
    UserUpdateMe,
)
from app.services.activity_service import log_activity
from app.services.auth_service import consume_token, create_reset_token, find_valid_token
from app.services.common import unique_email

router = APIRouter()


def _serialize_user(db: Session, user: User) -> UserOut:
    emp_id = db.scalar(select(Employee.id).where(Employee.user_id == user.id))
    return UserOut(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        last_login_at=user.last_login_at,
        created_at=user.created_at,
        employee_id=emp_id,
    )


def _issue_token_response(db: Session, user: User, remember_me: bool = False) -> TokenResponse:
    minutes = settings.REMEMBER_ME_EXPIRE_MINUTES if remember_me else settings.ACCESS_TOKEN_EXPIRE_MINUTES
    token = create_access_token(
        subject=user.id,
        expires_minutes=minutes,
        extra={"role": user.role, "email": user.email},
    )
    return TokenResponse(
        access_token=token,
        token_type="bearer",
        expires_in=minutes * 60,
        user=_serialize_user(db, user),
    )


@router.post("/register", response_model=TokenResponse, status_code=status.HTTP_201_CREATED, summary="Register a new user")
def register(user_in: UserRegister, db: Session = Depends(get_db)):
    normalized_email = user_in.email.lower().strip()
    if not unique_email(db, normalized_email, model=User):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    user = User(
        full_name=user_in.full_name.strip(),
        email=normalized_email,
        hashed_password=hash_password(user_in.password),
        role="employee",
        is_active=True,
        last_login_at=datetime.now(timezone.utc),
    )
    db.add(user)
    db.flush()

    # Auto-link to an existing employee record with the same email if unlinked
    matching_emp = db.scalar(
        select(Employee).where(func.lower(Employee.email) == normalized_email, Employee.user_id.is_(None))
    )
    if matching_emp:
        matching_emp.user_id = user.id

    log_activity(
        db,
        user=user,
        action="created",
        entity_type="user",
        entity_id=user.id,
        description=f"New account registered for {user.full_name} ({user.email})",
    )
    db.commit()
    db.refresh(user)
    return _issue_token_response(db, user, remember_me=False)


@router.post("/login", response_model=TokenResponse, summary="Login with email and password")
def login(user_in: UserLogin, db: Session = Depends(get_db)):
    normalized_email = user_in.email.lower().strip()
    user = db.scalar(select(User).where(func.lower(User.email) == normalized_email))
    if not user or not verify_password(user_in.password, user.hashed_password):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Invalid email or password",
        )
    if not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="This account has been deactivated. Contact an administrator.",
        )

    user.last_login_at = datetime.now(timezone.utc)
    log_activity(
        db,
        user=user,
        action="login",
        entity_type="auth",
        entity_id=user.id,
        description=f"{user.full_name} signed in",
    )
    db.commit()
    db.refresh(user)
    return _issue_token_response(db, user, remember_me=user_in.remember_me)


@router.post("/forgot-password", response_model=ForgotPasswordResponse, summary="Request password reset")
def forgot_password(data: ForgotPasswordRequest, db: Session = Depends(get_db)):
    normalized_email = data.email.lower().strip()
    user = db.scalar(select(User).where(func.lower(User.email) == normalized_email))
    generic_message = "If an account with that email exists, password reset instructions have been issued."

    if not user or not user.is_active:
        return ForgotPasswordResponse(message=generic_message)

    raw_token = create_reset_token(db, user)
    db.commit()

    if settings.RETURN_RESET_TOKEN:
        return ForgotPasswordResponse(
            message="Password reset token generated. Use it below to set a new password (development mode).",
            reset_token=raw_token,
        )
    return ForgotPasswordResponse(message=generic_message)


@router.post("/reset-password", response_model=MessageResponse, summary="Reset password with token")
def reset_password(data: ResetPasswordRequest, db: Session = Depends(get_db)):
    record = find_valid_token(db, data.token.strip())
    if not record:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid or expired password reset token",
        )

    user = db.get(User, record.user_id)
    if not user or not user.is_active:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Account is no longer active",
        )

    user.hashed_password = hash_password(data.new_password)
    consume_token(db, record)
    log_activity(
        db,
        user=user,
        action="updated",
        entity_type="auth",
        entity_id=user.id,
        description=f"Password reset completed for {user.email}",
    )
    db.commit()
    return MessageResponse(message="Password has been reset successfully. You can now sign in.")


@router.get("/me", response_model=UserOut, summary="Get current authenticated user")
def get_me(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return _serialize_user(db, current_user)


@router.put("/me", response_model=UserOut, summary="Update current user profile")
def update_me(
    payload: UserUpdateMe,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    normalized_email = payload.email.lower().strip()
    if not unique_email(db, normalized_email, model=User, exclude_id=current_user.id):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already in use")

    current_user.full_name = payload.full_name.strip()
    current_user.email = normalized_email
    log_activity(
        db,
        user=current_user,
        action="updated",
        entity_type="user",
        entity_id=current_user.id,
        description=f"Updated account profile for {current_user.full_name}",
    )
    db.commit()
    db.refresh(current_user)
    return _serialize_user(db, current_user)


@router.post("/change-password", response_model=MessageResponse, summary="Change password for current user")
def change_password(
    payload: ChangePasswordRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not verify_password(payload.current_password, current_user.hashed_password):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Current password is incorrect")
    current_user.hashed_password = hash_password(payload.new_password)
    log_activity(
        db,
        user=current_user,
        action="updated",
        entity_type="auth",
        entity_id=current_user.id,
        description=f"Password changed for {current_user.email}",
    )
    db.commit()
    return MessageResponse(message="Password updated successfully.")
