from datetime import datetime, timedelta, timezone
from hashlib import sha256
from secrets import token_urlsafe

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import settings
from app.models import PasswordResetToken, User
from app.services.activity_service import log_activity


def _hash_token(raw_token: str) -> str:
    return sha256(raw_token.encode("utf-8")).hexdigest()


def _as_utc(dt: datetime) -> datetime:
    # SQLite returns naive datetimes; treat them as UTC.
    return dt.replace(tzinfo=timezone.utc) if dt.tzinfo is None else dt


def create_reset_token(db: Session, user: User) -> str:
    # Invalidate previous outstanding tokens for this user.
    existing = db.scalars(
        select(PasswordResetToken).where(
            PasswordResetToken.user_id == user.id,
            PasswordResetToken.used_at.is_(None),
        )
    ).all()
    now = datetime.now(timezone.utc)
    for token in existing:
        token.used_at = now

    raw_token = token_urlsafe(32)
    record = PasswordResetToken(
        user_id=user.id,
        token_hash=_hash_token(raw_token),
        expires_at=now + timedelta(minutes=settings.RESET_TOKEN_EXPIRE_MINUTES),
    )
    db.add(record)
    log_activity(
        db,
        user=user,
        action="requested",
        entity_type="password_reset",
        entity_id=user.id,
        description=f"Password reset requested for {user.email}",
    )
    return raw_token


def find_valid_token(db: Session, raw_token: str) -> PasswordResetToken | None:
    record = db.scalar(select(PasswordResetToken).where(PasswordResetToken.token_hash == _hash_token(raw_token)))
    if record is None or record.used_at is not None:
        return None
    if _as_utc(record.expires_at) <= datetime.now(timezone.utc):
        return None
    return record


def consume_token(db: Session, record: PasswordResetToken) -> None:
    record.used_at = datetime.now(timezone.utc)
