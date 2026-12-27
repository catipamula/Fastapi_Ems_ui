from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel, Field
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.deps import get_current_user, require_hr
from app.models import Department, Employee, User
from app.schemas.department import DepartmentCreate, DepartmentOut, DepartmentUpdate
from app.services.activity_service import log_activity
from app.services.common import (
    department_employee_count,
    unique_department_code,
    unique_department_name,
)

router = APIRouter()


class AssignEmployeesRequest(BaseModel):
    employee_ids: list[int] = Field(min_length=1)


def _serialize_department(dept: Department, count: int) -> DepartmentOut:
    return DepartmentOut(
        id=dept.id,
        name=dept.name,
        code=dept.code,
        description=dept.description,
        location=dept.location,
        employee_count=count,
        created_at=dept.created_at,
        updated_at=dept.updated_at,
    )


@router.get("", response_model=list[DepartmentOut], summary="List all departments with employee counts")
def list_departments(
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    rows = db.execute(
        select(Department, func.count(Employee.id).label("employee_count"))
        .outerjoin(Employee, Employee.department_id == Department.id)
        .group_by(Department.id)
        .order_by(Department.name.asc())
    ).all()
    return [_serialize_department(dept, int(count or 0)) for dept, count in rows]


@router.get("/{department_id}", response_model=DepartmentOut, summary="Get department by ID")
def get_department(
    department_id: int,
    db: Session = Depends(get_db),
    _: User = Depends(get_current_user),
):
    dept = db.get(Department, department_id)
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")
    count = department_employee_count(db, department_id)
    return _serialize_department(dept, count)


@router.post("", response_model=DepartmentOut, status_code=status.HTTP_201_CREATED, summary="Create department")
def create_department(
    payload: DepartmentCreate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr),
):
    if not unique_department_name(db, payload.name):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Department name already exists")
    if not unique_department_code(db, payload.code):
        raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Department code already exists")

    dept = Department(**payload.model_dump())
    db.add(dept)
    db.flush()
    log_activity(
        db,
        user=current_user,
        action="created",
        entity_type="department",
        entity_id=dept.id,
        description=f"Created department {dept.name} ({dept.code})",
    )
    db.commit()
    db.refresh(dept)
    return _serialize_department(dept, 0)


@router.put("/{department_id}", response_model=DepartmentOut, summary="Update department")
def update_department(
    department_id: int,
    payload: DepartmentUpdate,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr),
):
    dept = db.get(Department, department_id)
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    data = payload.model_dump(exclude_unset=True)
    if "name" in data and data["name"] is not None:
        if not unique_department_name(db, data["name"], exclude_id=department_id):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Department name already exists")
    if "code" in data and data["code"] is not None:
        if not unique_department_code(db, data["code"], exclude_id=department_id):
            raise HTTPException(status_code=status.HTTP_409_CONFLICT, detail="Department code already exists")

    for key, value in data.items():
        setattr(dept, key, value)

    log_activity(
        db,
        user=current_user,
        action="updated",
        entity_type="department",
        entity_id=dept.id,
        description=f"Updated department {dept.name} ({dept.code})",
    )
    db.commit()
    db.refresh(dept)
    return _serialize_department(dept, department_employee_count(db, department_id))


@router.post("/{department_id}/assign", response_model=DepartmentOut, summary="Assign employees to department")
def assign_employees(
    department_id: int,
    payload: AssignEmployeesRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr),
):
    dept = db.get(Department, department_id)
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    employees = db.scalars(select(Employee).where(Employee.id.in_(payload.employee_ids))).all()
    if not employees:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="No matching employees found")

    for emp in employees:
        emp.department_id = dept.id

    log_activity(
        db,
        user=current_user,
        action="updated",
        entity_type="department",
        entity_id=dept.id,
        description=f"Assigned {len(employees)} employee(s) to {dept.name}",
    )
    db.commit()
    return _serialize_department(dept, department_employee_count(db, department_id))


@router.delete("/{department_id}", status_code=status.HTTP_200_OK, summary="Delete department")
def delete_department(
    department_id: int,
    db: Session = Depends(get_db),
    current_user: User = Depends(require_hr),
):
    dept = db.get(Department, department_id)
    if not dept:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Department not found")

    emp_count = department_employee_count(db, department_id)
    if emp_count > 0:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=f"Cannot delete '{dept.name}' because {emp_count} employee(s) are still assigned. Reassign them first.",
        )

    dept_name = dept.name
    dept_code = dept.code
    db.delete(dept)
    log_activity(
        db,
        user=current_user,
        action="deleted",
        entity_type="department",
        entity_id=department_id,
        description=f"Deleted department {dept_name} ({dept_code})",
    )
    db.commit()
    return {"message": f"Department '{dept_name}' deleted successfully."}
