from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.user import User
from app.schemas.operations import BudgetComparisonResponse, BudgetUpdateRequest
from app.services import budget_service

router = APIRouter(prefix="/budget", tags=["Budget"])


@router.get("", response_model=BudgetComparisonResponse)
def get_budget(
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> BudgetComparisonResponse:
    return budget_service.get_budget_comparison(db)


@router.put("", response_model=BudgetComparisonResponse)
def update_budget(
    payload: BudgetUpdateRequest,
    current_user: User = Depends(require_roles("Admin")),
    db: Session = Depends(get_db),
) -> BudgetComparisonResponse:
    return budget_service.update_budget(db, payload, current_user.email)
