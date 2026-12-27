from datetime import datetime

from pydantic import BaseModel, ConfigDict


class ActivityOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    user_id: int | None = None
    user_name: str | None = None
    action: str
    entity_type: str
    entity_id: int | None = None
    description: str
    created_at: datetime


class StatisticsOut(BaseModel):
    total_employees: int
    active_employees: int
    inactive_employees: int
    on_leave_employees: int
    total_departments: int
    recently_joined: int
    total_users: int
    average_salary: float
    recent_hires: list[dict]


class DepartmentStat(BaseModel):
    department_id: int | None
    name: str
    code: str
    total: int
    active: int
    inactive: int
    average_salary: float


class MonthlyRegistration(BaseModel):
    month: str
    label: str
    count: int


class AnalyticsOut(BaseModel):
    department_distribution: list[dict]
    status_distribution: list[dict]
    monthly_registrations: list[MonthlyRegistration]
    department_stats: list[DepartmentStat]
    gender_distribution: list[dict]


class RecentActivitiesOut(BaseModel):
    recent_employees: list[ActivityOut]
    recent_updates: list[ActivityOut]
    recent_departments: list[ActivityOut]
