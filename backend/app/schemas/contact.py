from datetime import datetime

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator


class ContactCreate(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    subject: str = Field(min_length=3, max_length=200)
    message: str = Field(min_length=10, max_length=3000)

    @field_validator("full_name", "subject", "message")
    @classmethod
    def strip_text(cls, v: str) -> str:
        return v.strip()


class ContactOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    full_name: str
    email: EmailStr
    subject: str
    message: str
    is_read: bool
    created_at: datetime
