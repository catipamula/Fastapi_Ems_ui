from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.deps import require_admin, require_hr
from app.models import ContactMessage, User
from app.schemas.contact import ContactCreate, ContactOut

router = APIRouter()


@router.post("", response_model=ContactOut, status_code=status.HTTP_201_CREATED, summary="Submit a contact inquiry")
def submit_contact_message(payload: ContactCreate, db: Session = Depends(get_db)):
    msg = ContactMessage(
        full_name=payload.full_name,
        email=payload.email.lower().strip(),
        subject=payload.subject,
        message=payload.message,
    )
    db.add(msg)
    db.commit()
    db.refresh(msg)
    return msg


@router.get("", response_model=list[ContactOut], summary="List contact inquiries (Admin/HR)")
def list_contact_messages(
    db: Session = Depends(get_db),
    _: User = Depends(require_hr),
):
    return list(db.scalars(select(ContactMessage).order_by(ContactMessage.created_at.desc())).all())


@router.patch("/{message_id}/read", response_model=ContactOut, summary="Toggle read status of a contact message")
def mark_contact_read(
    message_id: int,
    is_read: bool = True,
    db: Session = Depends(get_db),
    _: User = Depends(require_hr),
):
    msg = db.get(ContactMessage, message_id)
    if not msg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    msg.is_read = is_read
    db.commit()
    db.refresh(msg)
    return msg


@router.delete("/{message_id}", status_code=status.HTTP_200_OK, summary="Delete a contact message")
def delete_contact_message(
    message_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(require_admin),
):
    msg = db.get(ContactMessage, message_id)
    if not msg:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Message not found")
    db.delete(msg)
    db.commit()
    return {"message": "Inquiry deleted successfully."}
