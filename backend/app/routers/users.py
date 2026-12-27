from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import hash_password
from app.database import get_db
from app.dependencies.deps import require_admin
from app.models import Employee, User
from app.schemas.user import AdminUserCreate, AdminUserOut, AdminUserUpdate
from app.services.activity_service import log_activity
from app.services.common import unique_email

router = APIRouter()


def _serialize(db: Session, user: User) -> AdminUserOut:
    emp_id = db.scalar(select(Employee.id).where(Employee.user_id == user.id))
    return AdminUserOut(
        id=user.id,
        full_name=user.full_name,
        email=user.email,
        role=user.role,
        is_active=user.is_active,
        last_login_at=user.last_login_at,
        created_at=user.created_at,
        employee_id=emp_id,
    )


@router.get("", response_model=list[AdminUserOut], summary="List all system users (Admin only)")
def list_users(db: Session = Depends(get_db), _: User = Depends(require_admin)):
    users = db.scalars(select(User).order_by(User.created_at.desc())).all()
    emp_map = dict(db.execute(select(Employee.user_id, Employee.id).where(Employee.user_id.is_not(None))).all())
    return [
        AdminUserOut(
            id=u.id,
            full_name=u.full_name,
            email=u.email,
            role=u.role,
            is_active=u.is_active,
            last_login_at=u.last_login_at,
            created_at=u.created_at,
            employee_id=emp_map.get(u.id),
        )
        for u in users
    ]


@router.post("", response_model=AdminUserOut, status_code=status.HTTP_201_CREATED, summary="Create a user (Admin only)")
def create_user(
    payload: AdminUserCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    normalized_email = payload.email.lower().strip()
    if not unique_email(db, normalized_email, model=User):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already registered")

    user = User(
        full_name=payload.full_name.strip(),
        email=normalized_email,
        hashed_password=hash_password(payload.password),
        role=payload.role,
        is_active=True,
    )
    db.add(user)
    db.flush()
    log_activity(
        db,
        user=current_user,
        action="created",
        entity_type="user",
        entity_id=user.id,
        description=f"Created {user.role} account for {user.full_name}",
    )
    db.commit()
    db.refresh(user)
    return _serialize(db, user)


@router.put("/{user_id}", response_model=AdminUserOut, summary="Update user account (Admin only)")
def update_user(
    user_id: int,
    payload: AdminUserUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    data = payload.model_dump(exclude_unset=True)
    if user.id == current_user.id:
        if data.get("is_active") is False:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot deactivate your own account")
        if data.get("role") and data["role"] != "admin":
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot demote your own account")

    if "email" in data and data["email"] is not None:
        normalized_email = data["email"].lower().strip()
        if not unique_email(db, normalized_email, model=User, exclude_id=user.id):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already in use")
        user.email = normalized_email
    if "full_name" in data and data["full_name"] is not None:
        user.full_name = data["full_name"].strip()
    if "role" in data and data["role"] is not None:
        user.role = data["role"]
    if "is_active" in data and data["is_active"] is not None:
        user.is_active = data["is_active"]
    if data.get("password"):
        user.hashed_password = hash_password(data["password"])

    log_activity(
        db,
        user=current_user,
        action="updated",
        entity_type="user",
        entity_id=user.id,
        description=f"Updated account settings for {user.full_name}",
    )
    db.commit()
    db.refresh(user)
    return _serialize(db, user)


@router.delete("/{user_id}", status_code=status.HTTP_200_OK, summary="Delete user account (Admin only)")
def delete_user(
    user_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_admin),
):
    if user_id == current_user.id:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="You cannot delete your own account")
    user = db.get(User, user_id)
    if not user:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="User not found")

    name = user.full_name
    db.delete(user)
    log_activity(
        db,
        user=current_user,
        action="deleted",
        entity_type="user",
        entity_id=user_id,
        description=f"Deleted user account for {name}",
    )
    db.commit()
    return {"message": f"User '{name}' deleted successfully."}
