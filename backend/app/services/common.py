from datetime import date

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Department, Employee, User


def next_employee_code(db: Session) -> str:
    """Generate the next sequential employee ID such as EMP-0007."""
    last = db.scalar(select(func.max(Employee.id)))
    candidate = (last or 0) + 1
    while True:
        code = f"EMP-{candidate:04d}"
        exists = db.scalar(select(Employee.id).where(Employee.employee_code == code))
        if not exists:
            return code
        candidate += 1


def department_employee_count(db: Session, department_id: int) -> int:
    return db.scalar(select(func.count(Employee.id)).where(Employee.department_id == department_id)) or 0


def unique_department_name(db: Session, name: str, exclude_id: int | None = None) -> bool:
    stmt = select(Department.id).where(func.lower(Department.name) == name.lower())
    if exclude_id is not None:
        stmt = stmt.where(Department.id != exclude_id)
    return db.scalar(stmt) is None


def unique_department_code(db: Session, code: str, exclude_id: int | None = None) -> bool:
    stmt = select(Department.id).where(func.lower(Department.code) == code.lower())
    if exclude_id is not None:
        stmt = stmt.where(Department.id != exclude_id)
    return db.scalar(stmt) is None


def unique_email(db: Session, email: str, model=User, exclude_id: int | None = None) -> bool:
    stmt = select(model.id).where(func.lower(model.email) == email.lower())
    if exclude_id is not None:
        stmt = stmt.where(model.id != exclude_id)
    return db.scalar(stmt) is None


def months_ago(n: int) -> date:
    today = date.today()
    year = today.year
    month = today.month - n
    while month <= 0:
        month += 12
        year -= 1
    return date(year, month, 1)
