import csv
import io
import math
import uuid
from pathlib import Path

from fastapi import APIRouter, Depends, File, HTTPException, Query, UploadFile, status
from fastapi.responses import StreamingResponse
from sqlalchemy import asc, desc, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.core.config import BASE_DIR, settings
from app.database import get_db
from app.dependencies.deps import get_current_user, require_hr
from app.models import Department, Employee, User
from app.schemas.employee import (
    EmployeeCreate,
    EmployeeListResponse,
    EmployeeOut,
    EmployeeSelfUpdate,
    EmployeeUpdate,
)
from app.services.activity_service import log_activity
from app.services.common import next_employee_code, unique_email

router = APIRouter()

UPLOAD_DIR = BASE_DIR / "uploads" / "avatars"
ALLOWED_IMAGE_TYPES = {
    "image/jpeg": ".jpg",
    "image/png": ".png",
    "image/webp": ".webp",
    "image/gif": ".gif",
}

SORT_COLUMNS = {
    "employee_code": Employee.employee_code,
    "full_name": Employee.full_name,
    "email": Employee.email,
    "designation": Employee.designation,
    "joining_date": Employee.joining_date,
    "salary": Employee.salary,
    "employment_status": Employee.employment_status,
    "created_at": Employee.created_at,
}


def _csv_safe(value: object) -> str:
    text = "" if value is None else str(value)
    if text and text[0] in ("=", "+", "-", "@", "\t", "\r"):
        return f"'{text}"
    return text


def _build_list_query(search: str | None, department_id: int | None, employment_status: str | None):
    stmt = select(Employee).options(joinedload(Employee.department))
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            or_(
                Employee.full_name.ilike(pattern),
                Employee.employee_code.ilike(pattern),
                Employee.email.ilike(pattern),
                Employee.designation.ilike(pattern),
            )
        )
    if department_id is not None:
        stmt = stmt.where(Employee.department_id == department_id)
    if employment_status:
        stmt = stmt.where(Employee.employment_status == employment_status)
    return stmt


@router.get("/export", summary="Export employees to CSV")
def export_employees_csv(
    search: str | None = Query(default=None),
    department_id: int | None = Query(default=None),
    employment_status: str | None = Query(default=None, alias="status"),
    db: Session = Depends(get_db),
    _: User = Depends(require_hr),
):
    stmt = _build_list_query(search, department_id, employment_status).order_by(Employee.employee_code.asc())
    employees = db.scalars(stmt).all()

    buffer = io.StringIO()
    writer = csv.writer(buffer)
    writer.writerow(
        [
            "Employee ID",
            "Full Name",
            "Email",
            "Phone",
            "Gender",
            "Date of Birth",
            "Department",
            "Designation",
            "Joining Date",
            "Salary",
            "Employment Status",
            "Address",
        ]
    )
    for emp in employees:
        writer.writerow(
            [
                _csv_safe(emp.employee_code),
                _csv_safe(emp.full_name),
                _csv_safe(emp.email),
                _csv_safe(emp.phone),
                _csv_safe(emp.gender),
                _csv_safe(emp.date_of_birth.isoformat() if emp.date_of_birth else ""),
                _csv_safe(emp.department.name if emp.department else "Unassigned"),
                _csv_safe(emp.designation),
                _csv_safe(emp.joining_date.isoformat()),
                _csv_safe(f"{emp.salary:.2f}"),
                _csv_safe(emp.employment_status),
                _csv_safe(emp.address or ""),
            ]
        )

    buffer.seek(0)
    return StreamingResponse(
        iter([buffer.getvalue()]),
        media_type="text/csv; charset=utf-8",
        headers={"Content-Disposition": 'attachment; filename="peopleflow_employees.csv"'},
    )


@router.get("/me", response_model=EmployeeOut, summary="Get logged-in employee profile")
def get_my_employee_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    emp = db.scalar(
        select(Employee).options(joinedload(Employee.department)).where(Employee.user_id == current_user.id)
    )
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No employee record is linked to your account yet.",
        )
    return emp


@router.put("/me", response_model=EmployeeOut, summary="Update own permitted personal information")
def update_my_employee_profile(
    payload: EmployeeSelfUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    emp = db.scalar(
        select(Employee).options(joinedload(Employee.department)).where(Employee.user_id == current_user.id)
    )
    if not emp:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="No employee record is linked to your account yet.",
        )
    data = payload.model_dump(exclude_unset=True)
    for key, value in data.items():
        setattr(emp, key, value)

    log_activity(
        db,
        user=current_user,
        action="self_updated",
        entity_type="employee",
        entity_id=emp.id,
        description=f"{emp.full_name} updated their personal contact details",
    )
    db.commit()
    db.refresh(emp)
    return emp


@router.get("", response_model=EmployeeListResponse, summary="List employees with search, filters, sorting, pagination")
def list_employees(
    search: str | None = Query(default=None),
    department_id: int | None = Query(default=None),
    employment_status: str | None = Query(default=None, alias="status"),
    sort_by: str = Query(default="created_at"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=10, ge=1, le=100),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    stmt = _build_list_query(search, department_id, employment_status)

    # Strict backend RBAC: employees can only view their own linked record
    if current_user.role == "employee":
        stmt = stmt.where(Employee.user_id == current_user.id)

    count_stmt = select(func.count()).select_from(stmt.subquery())
    total = db.scalar(count_stmt) or 0

    col = SORT_COLUMNS.get(sort_by, Employee.created_at)
    order_fn = asc if sort_order == "asc" else desc
    stmt = stmt.order_by(order_fn(col), Employee.id.desc())
    stmt = stmt.offset((page - 1) * page_size).limit(page_size)

    items = list(db.scalars(stmt).all())
    total_pages = max(1, math.ceil(total / page_size)) if total else 1
    return EmployeeListResponse(
        items=items,
        total=total,
        page=page,
        page_size=page_size,
        total_pages=total_pages,
    )


@router.post("", response_model=EmployeeOut, status_code=status.HTTP_201_CREATED, summary="Create a new employee")
def create_employee(
    payload: EmployeeCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr),
):
    normalized_email = payload.email.lower().strip()
    if not unique_email(db, normalized_email, model=Employee):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="An employee with this email already exists")

    dept = None
    if payload.department_id is not None:
        dept = db.get(Department, payload.department_id)
        if not dept:
            raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Selected department does not exist")

    data = payload.model_dump()
    data["email"] = normalized_email
    emp = Employee(
        employee_code=next_employee_code(db),
        **data,
    )

    # Link to an existing unlinked user with matching email if one exists
    matching_user = db.scalar(select(User).where(func.lower(User.email) == normalized_email))
    if matching_user:
        already_linked = db.scalar(select(Employee.id).where(Employee.user_id == matching_user.id))
        if not already_linked:
            emp.user_id = matching_user.id

    db.add(emp)
    db.flush()
    dept_label = dept.name if dept else "Unassigned"
    log_activity(
        db,
        user=current_user,
        action="created",
        entity_type="employee",
        entity_id=emp.id,
        description=f"Added {emp.full_name} ({emp.employee_code}) to {dept_label}",
    )
    db.commit()
    emp = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == emp.id))
    return emp


@router.get("/{employee_id}", response_model=EmployeeOut, summary="Get employee by ID")
def get_employee(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    emp = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == employee_id))
    if not emp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

    if current_user.role == "employee" and emp.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only view your own profile")
    return emp


@router.put("/{employee_id}", response_model=EmployeeOut, summary="Update employee")
def update_employee(
    employee_id: int,
    payload: EmployeeUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    emp = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == employee_id))
    if not emp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

    data = payload.model_dump(exclude_unset=True)

    if current_user.role == "employee":
        if emp.user_id != current_user.id:
            raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own profile")
        allowed_fields = {"phone", "address", "profile_picture"}
        forbidden = set(data.keys()) - allowed_fields
        if forbidden:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail=f"You do not have permission to update: {', '.join(sorted(forbidden))}",
            )
        for key, value in data.items():
            setattr(emp, key, value)
        log_activity(
            db,
            user=current_user,
            action="self_updated",
            entity_type="employee",
            entity_id=emp.id,
            description=f"{emp.full_name} updated their personal details",
        )
    else:
        if "email" in data and data["email"] is not None:
            normalized_email = data["email"].lower().strip()
            if not unique_email(db, normalized_email, model=Employee, exclude_id=emp.id):
                raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Email is already used by another employee")
            data["email"] = normalized_email

        if "department_id" in data and data["department_id"] is not None:
            dept = db.get(Department, data["department_id"])
            if not dept:
                raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="Selected department does not exist")

        for key, value in data.items():
            setattr(emp, key, value)

        log_activity(
            db,
            user=current_user,
            action="updated",
            entity_type="employee",
            entity_id=emp.id,
            description=f"Updated record for {emp.full_name} ({emp.employee_code})",
        )

    db.commit()
    emp = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == emp.id))
    return emp


@router.post("/{employee_id}/avatar", response_model=EmployeeOut, summary="Upload employee profile picture")
async def upload_employee_avatar(
    employee_id: int,
    file: UploadFile = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    emp = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == employee_id))
    if not emp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")
    if current_user.role == "employee" and emp.user_id != current_user.id:
        raise HTTPException(status_code=status.HTTP_403_FORBIDDEN, detail="You can only update your own profile picture")

    ext = ALLOWED_IMAGE_TYPES.get(file.content_type or "")
    if not ext:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Only JPEG, PNG, WebP, and GIF images are supported",
        )

    contents = await file.read()
    max_bytes = settings.MAX_UPLOAD_SIZE_MB * 1024 * 1024
    if len(contents) > max_bytes:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail=f"Image must be smaller than {settings.MAX_UPLOAD_SIZE_MB} MB",
        )

    UPLOAD_DIR.mkdir(parents=True, exist_ok=True)
    filename = f"emp_{emp.id}_{uuid.uuid4().hex[:10]}{ext}"
    target_path = Path(UPLOAD_DIR) / filename
    target_path.write_bytes(contents)

    emp.profile_picture = f"/uploads/avatars/{filename}"
    log_activity(
        db,
        user=current_user,
        action="updated",
        entity_type="employee",
        entity_id=emp.id,
        description=f"Updated profile picture for {emp.full_name}",
    )
    db.commit()
    emp = db.scalar(select(Employee).options(joinedload(Employee.department)).where(Employee.id == emp.id))
    return emp


@router.delete("/{employee_id}", status_code=status.HTTP_200_OK, summary="Delete employee")
def delete_employee(
    employee_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr),
):
    emp = db.get(Employee, employee_id)
    if not emp:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Employee not found")

    emp_name = emp.full_name
    emp_code = emp.employee_code
    db.delete(emp)
    log_activity(
        db,
        user=current_user,
        action="deleted",
        entity_type="employee",
        entity_id=employee_id,
        description=f"Removed employee {emp_name} ({emp_code})",
    )
    db.commit()
    return {"message": f"Employee {emp_name} ({emp_code}) deleted successfully."}
