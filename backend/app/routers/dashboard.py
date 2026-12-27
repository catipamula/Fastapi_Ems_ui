from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies.deps import require_hr
from app.models import User
from app.schemas.dashboard import AnalyticsOut, RecentActivitiesOut, StatisticsOut
from app.services.dashboard_service import get_analytics, get_recent_activities, get_statistics

router = APIRouter()


@router.get("/statistics", response_model=StatisticsOut, summary="Dashboard summary statistics")
def dashboard_statistics(
    db: Session = Depends(get_db),
    _: User = Depends(require_hr),
):
    return get_statistics(db)


@router.get("/analytics", response_model=AnalyticsOut, summary="Dashboard analytics for charts")
def dashboard_analytics(
    db: Session = Depends(get_db),
    _: User = Depends(require_hr),
):
    return get_analytics(db)


@router.get("/recent-activities", response_model=RecentActivitiesOut, summary="Recent system activities")
def dashboard_recent_activities(
    db: Session = Depends(get_db),
    _: User = Depends(require_hr),
):
    return get_recent_activities(db)
