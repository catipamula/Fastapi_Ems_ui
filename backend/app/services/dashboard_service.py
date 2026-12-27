from datetime import date, datetime, timedelta, timezone

from sqlalchemy import case, extract, func, select
from sqlalchemy.orm import Session

from app.models import ActivityLog, Department, Employee, User
from app.schemas.dashboard import (
    ActivityOut,
    AnalyticsOut,
    DepartmentStat,
    MonthlyRegistration,
    RecentActivitiesOut,
    StatisticsOut,
)
from app.services.activity_service import log_activity  # noqa: F401  (re-export convenience)

MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"]


def get_statistics(db: Session) -> StatisticsOut:
    today = date.today()
    thirty_days_ago = today - timedelta(days=30)

    total_employees = db.scalar(select(func.count(Employee.id))) or 0
    active = db.scalar(select(func.count(Employee.id)).where(Employee.employment_status == "Active")) or 0
    inactive = db.scalar(select(func.count(Employee.id)).where(Employee.employment_status == "Inactive")) or 0
    on_leave = db.scalar(select(func.count(Employee.id)).where(Employee.employment_status == "On Leave")) or 0
    total_departments = db.scalar(select(func.count(Department.id))) or 0
    recently_joined = (
        db.scalar(select(func.count(Employee.id)).where(Employee.joining_date >= thirty_days_ago, Employee.joining_date <= today))
        or 0
    )
    total_users = db.scalar(select(func.count(User.id))) or 0
    avg_salary = db.scalar(select(func.avg(Employee.salary))) or 0

    recent_rows = db.execute(
        select(Employee, Department.name)
        .outerjoin(Department, Employee.department_id == Department.id)
        .order_by(Employee.created_at.desc())
        .limit(5)
    ).all()
    recent_hires = [
        {
            "id": emp.id,
            "employee_code": emp.employee_code,
            "full_name": emp.full_name,
            "designation": emp.designation,
            "department": dept_name,
            "profile_picture": emp.profile_picture,
            "joining_date": emp.joining_date.isoformat(),
            "employment_status": emp.employment_status,
            "created_at": emp.created_at.isoformat(),
        }
        for emp, dept_name in recent_rows
    ]

    return StatisticsOut(
        total_employees=total_employees,
        active_employees=active,
        inactive_employees=inactive,
        on_leave_employees=on_leave,
        total_departments=total_departments,
        recently_joined=recently_joined,
        total_users=total_users,
        average_salary=round(float(avg_salary), 2),
        recent_hires=recent_hires,
    )


def get_analytics(db: Session) -> AnalyticsOut:
    # Department distribution
    dept_rows = db.execute(
        select(
            Department.id,
            Department.name,
            Department.code,
            func.count(Employee.id).label("total"),
            func.sum(case((Employee.employment_status == "Active", 1), else_=0)).label("active"),
            func.avg(Employee.salary).label("avg_salary"),
        )
        .outerjoin(Employee, Employee.department_id == Department.id)
        .group_by(Department.id)
        .order_by(func.count(Employee.id).desc(), Department.name)
    ).all()

    department_distribution = []
    department_stats: list[DepartmentStat] = []
    for dept_id, name, code, total, active, avg_salary in dept_rows:
        total = int(total or 0)
        active = int(active or 0)
        department_distribution.append({"name": name, "code": code, "value": total})
        department_stats.append(
            DepartmentStat(
                department_id=dept_id,
                name=name,
                code=code,
                total=total,
                active=active,
                inactive=total - active,
                average_salary=round(float(avg_salary or 0), 2),
            )
        )

    unassigned = db.scalar(select(func.count(Employee.id)).where(Employee.department_id.is_(None))) or 0
    if unassigned:
        department_distribution.append({"name": "Unassigned", "code": "—", "value": int(unassigned)})
        department_stats.append(
            DepartmentStat(
                department_id=None,
                name="Unassigned",
                code="—",
                total=int(unassigned),
                active=int(
                    db.scalar(
                        select(func.count(Employee.id)).where(
                            Employee.department_id.is_(None), Employee.employment_status == "Active"
                        )
                    )
                    or 0
                ),
                inactive=0,
                average_salary=0,
            )
        )

    # Status distribution
    status_rows = db.execute(
        select(Employee.employment_status, func.count(Employee.id)).group_by(Employee.employment_status)
    ).all()
    status_distribution = [{"name": status, "value": int(count)} for status, count in status_rows]

    # Gender distribution
    gender_rows = db.execute(select(Employee.gender, func.count(Employee.id)).group_by(Employee.gender)).all()
    gender_distribution = [{"name": gender, "value": int(count)} for gender, count in gender_rows]

    # Monthly registrations for the last 12 months (by joining date)
    today = date.today()
    start_year, start_month = today.year, today.month - 11
    while start_month <= 0:
        start_month += 12
        start_year -= 1
    start_date = date(start_year, start_month, 1)

    month_rows = db.execute(
        select(
            extract("year", Employee.joining_date).label("y"),
            extract("month", Employee.joining_date).label("m"),
            func.count(Employee.id),
        )
        .where(Employee.joining_date >= start_date)
        .group_by("y", "m")
    ).all()
    counts = {(int(y), int(m)): int(c) for y, m, c in month_rows}

    monthly: list[MonthlyRegistration] = []
    year, month = start_year, start_month
    for _ in range(12):
        key = f"{year:04d}-{month:02d}"
        monthly.append(
            MonthlyRegistration(
                month=key,
                label=f"{MONTH_LABELS[month - 1]} {str(year)[2:]}",
                count=counts.get((year, month), 0),
            )
        )
        month += 1
        if month > 12:
            month = 1
            year += 1

    return AnalyticsOut(
        department_distribution=department_distribution,
        status_distribution=status_distribution,
        monthly_registrations=monthly,
        department_stats=department_stats,
        gender_distribution=gender_distribution,
    )


def _to_activity(row: ActivityLog, user_name: str | None) -> ActivityOut:
    return ActivityOut(
        id=row.id,
        user_id=row.user_id,
        user_name=user_name,
        action=row.action,
        entity_type=row.entity_type,
        entity_id=row.entity_id,
        description=row.description,
        created_at=row.created_at,
    )


def _recent(db: Session, *, entity_type: str, actions: tuple[str, ...] | None = None, limit: int = 5) -> list[ActivityOut]:
    stmt = (
        select(ActivityLog, User.full_name)
        .outerjoin(User, ActivityLog.user_id == User.id)
        .where(ActivityLog.entity_type == entity_type)
        .order_by(ActivityLog.created_at.desc(), ActivityLog.id.desc())
        .limit(limit)
    )
    if actions:
        stmt = stmt.where(ActivityLog.action.in_(actions))
    return [_to_activity(log, name) for log, name in db.execute(stmt).all()]


def get_recent_activities(db: Session) -> RecentActivitiesOut:
    return RecentActivitiesOut(
        recent_employees=_recent(db, entity_type="employee", actions=("created",)),
        recent_updates=_recent(db, entity_type="employee", actions=("updated", "self_updated")),
        recent_departments=_recent(db, entity_type="department"),
    )
