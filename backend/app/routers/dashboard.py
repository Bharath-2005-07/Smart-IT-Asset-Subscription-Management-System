from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.user import User
from app.schemas.dashboard import (
    DashboardExpensesResponse,
    DashboardSummaryResponse,
    DashboardUpcomingResponse,
)
from app.schemas.operations import (
    RecommendationsResponse,
    ReminderTriggerRequest,
    ReminderTriggerResponse,
)
from app.services import dashboard_service, recommendations, reminders

router = APIRouter(prefix="/dashboard", tags=["Dashboard"])


@router.get("/summary", response_model=DashboardSummaryResponse)
def get_dashboard_summary(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardSummaryResponse:
    return dashboard_service.get_dashboard_summary(db)


@router.get("/expenses", response_model=DashboardExpensesResponse)
def get_dashboard_expenses(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardExpensesResponse:
    return dashboard_service.get_dashboard_expenses(db)


@router.get("/upcoming-renewals", response_model=DashboardUpcomingResponse)
def get_dashboard_upcoming_renewals(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> DashboardUpcomingResponse:
    return dashboard_service.get_dashboard_upcoming(db)


@router.get("/recommendations", response_model=RecommendationsResponse)
def get_recommendations(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> RecommendationsResponse:
    return recommendations.get_cost_optimization_recommendations(db)


@router.post("/send-renewal-reminders", response_model=ReminderTriggerResponse)
def send_renewal_reminders(
    payload: ReminderTriggerRequest | None = None,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> ReminderTriggerResponse:
    recipient = payload.recipient_email if payload else "it-ops@payassured.local"
    return reminders.trigger_renewal_reminders(db, recipient)
