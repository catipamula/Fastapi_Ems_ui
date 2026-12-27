from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

EmploymentStatus = Literal["Active", "Inactive", "On Leave", "Resigned", "Terminated"]
Gender = Literal["Male", "Female", "Other"]


def _validate_name(v: str) -> str:
    v = v.strip()
    if len(v) < 2:
        raise ValueError("Full name must be at least 2 characters long")
    if not all(ch.isalpha() or ch in " .'-" for ch in v):
        raise ValueError("Full name may only contain letters, spaces, apostrophes, hyphens and dots")
    return v


def _validate_phone(v: str) -> str:
    v = v.strip()
    digits = [c for c in v if c.isdigit()]
    allowed = set("0123456789+ -()")
    if not all(c in allowed for c in v):
        raise ValueError("Phone number contains invalid characters")
    if len(digits) < 7 or len(digits) > 15:
        raise ValueError("Phone number must contain 7 to 15 digits")
    return v


class EmployeeBase(BaseModel):
    full_name: str = Field(min_length=2, max_length=120)
    email: EmailStr
    phone: str = Field(max_length=30)
    profile_picture: str | None = Field(default=None, max_length=500)
    gender: Gender
    date_of_birth: date | None = None
    address: str | None = Field(default=None, max_length=500)
    department_id: int | None = None
    designation: str = Field(min_length=2, max_length=120)
    joining_date: date
    salary: Decimal = Field(ge=0, le=Decimal("9999999999.99"), decimal_places=2)
    employment_status: EmploymentStatus = "Active"

    @field_validator("full_name")
    @classmethod
    def valid_name(cls, v: str) -> str:
        return _validate_name(v)

    @field_validator("phone")
    @classmethod
    def valid_phone(cls, v: str) -> str:
        return _validate_phone(v)

    @field_validator("designation")
    @classmethod
    def valid_designation(cls, v: str) -> str:
        v = v.strip()
        if len(v) < 2:
            raise ValueError("Designation must be at least 2 characters long")
        return v

    @field_validator("address", "profile_picture")
    @classmethod
    def blank_to_none(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = v.strip()
        return v or None


class EmployeeCreate(EmployeeBase):
    @field_validator("date_of_birth")
    @classmethod
    def dob_not_future(cls, v: date | None) -> date | None:
        if v and v >= date.today():
            raise ValueError("Date of birth must be in the past")
        return v

    @field_validator("joining_date")
    @classmethod
    def joining_not_far_future(cls, v: date) -> date:
        if v > date.today().replace(year=date.today().year + 1):
            raise ValueError("Joining date cannot be more than a year in the future")
        return v


class EmployeeUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=2, max_length=120)
    email: EmailStr | None = None
    phone: str | None = Field(default=None, max_length=30)
    profile_picture: str | None = Field(default=None, max_length=500)
    gender: Gender | None = None
    date_of_birth: date | None = None
    address: str | None = Field(default=None, max_length=500)
    department_id: int | None = None
    designation: str | None = Field(default=None, min_length=2, max_length=120)
    joining_date: date | None = None
    salary: Decimal | None = Field(default=None, ge=0, le=Decimal("9999999999.99"), decimal_places=2)
    employment_status: EmploymentStatus | None = None

    @field_validator("full_name")
    @classmethod
    def valid_name(cls, v: str | None) -> str | None:
        return _validate_name(v) if v is not None else v

    @field_validator("phone")
    @classmethod
    def valid_phone(cls, v: str | None) -> str | None:
        return _validate_phone(v) if v is not None else v

    @field_validator("designation")
    @classmethod
    def valid_designation(cls, v: str | None) -> str | None:
        if v is not None:
            v = v.strip()
            if len(v) < 2:
                raise ValueError("Designation must be at least 2 characters long")
        return v

    @field_validator("address", "profile_picture")
    @classmethod
    def blank_to_none(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = v.strip()
        return v or None


class EmployeeSelfUpdate(BaseModel):
    """Fields an employee may update on their own record."""

    phone: str | None = Field(default=None, max_length=30)
    address: str | None = Field(default=None, max_length=500)
    profile_picture: str | None = Field(default=None, max_length=500)

    @field_validator("phone")
    @classmethod
    def valid_phone(cls, v: str | None) -> str | None:
        return _validate_phone(v) if v is not None else v

    @field_validator("address", "profile_picture")
    @classmethod
    def blank_to_none(cls, v: str | None) -> str | None:
        if v is None:
            return None
        v = v.strip()
        return v or None


class DepartmentBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    code: str


class EmployeeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_code: str
    user_id: int | None = None
    full_name: str
    email: EmailStr
    phone: str
    profile_picture: str | None = None
    gender: str
    date_of_birth: date | None = None
    address: str | None = None
    department_id: int | None = None
    department: DepartmentBrief | None = None
    designation: str
    joining_date: date
    salary: Decimal
    employment_status: str
    created_at: datetime
    updated_at: datetime


class EmployeeListResponse(BaseModel):
    items: list[EmployeeOut]
    total: int
    page: int
    page_size: int
    total_pages: int
