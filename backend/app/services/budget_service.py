from decimal import ROUND_HALF_UP, Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.operations import TechnologyBudget
from app.models.subscription import Subscription
from app.schemas.operations import BudgetComparisonResponse, BudgetUpdateRequest
from app.services.finance import monthly_equivalent_cost, round_inr

DEFAULT_MONTHLY_BUDGET = Decimal("125000.00")


def get_budget_comparison(db: Session) -> BudgetComparisonResponse:
    budget_row = db.scalar(select(TechnologyBudget).order_by(TechnologyBudget.id.asc()))
    budget_amt = round_inr(budget_row.monthly_budget_inr) if budget_row else DEFAULT_MONTHLY_BUDGET
    threshold = budget_row.alert_threshold_pct if budget_row else 85

    active_subs = db.scalars(
        select(Subscription).where(Subscription.subscription_status == "Active")
    ).all()
    current_spend = sum(
        (monthly_equivalent_cost(s.subscription_cost, s.billing_cycle) for s in active_subs),
        start=Decimal("0.00"),
    )
    current_spend = round_inr(current_spend)
    variance = round_inr(budget_amt - current_spend)

    util_pct = (
        ((current_spend / budget_amt) * Decimal("100")).quantize(
            Decimal("0.01"), rounding=ROUND_HALF_UP
        )
        if budget_amt > 0
        else Decimal("0.00")
    )

    return BudgetComparisonResponse(
        monthly_budget_inr=budget_amt,
        alert_threshold_pct=threshold,
        current_monthly_spend_inr=current_spend,
        variance_inr=variance,
        budget_utilization_pct=util_pct,
        near_threshold=util_pct >= Decimal(threshold) and current_spend <= budget_amt,
        over_budget=current_spend > budget_amt,
        updated_by=budget_row.updated_by if budget_row else None,
        updated_at=budget_row.updated_at if budget_row else None,
    )


def update_budget(
    db: Session, payload: BudgetUpdateRequest, updated_by_email: str
) -> BudgetComparisonResponse:
    budget_row = db.scalar(select(TechnologyBudget).order_by(TechnologyBudget.id.asc()))
    if budget_row is None:
        budget_row = TechnologyBudget(
            monthly_budget_inr=round_inr(payload.monthly_budget_inr),
            alert_threshold_pct=payload.alert_threshold_pct,
            updated_by=updated_by_email,
        )
        db.add(budget_row)
    else:
        budget_row.monthly_budget_inr = round_inr(payload.monthly_budget_inr)
        budget_row.alert_threshold_pct = payload.alert_threshold_pct
        budget_row.updated_by = updated_by_email

    db.commit()
    return get_budget_comparison(db)
