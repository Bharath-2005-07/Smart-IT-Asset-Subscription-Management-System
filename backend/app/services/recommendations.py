from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models.subscription import Subscription
from app.schemas.operations import OptimizationRecommendation, RecommendationsResponse
from app.services.dates import is_within_next_30_days, today_ist
from app.services.finance import (
    calculate_unused_licenses,
    calculate_utilization_pct,
    estimated_monthly_unused_cost,
    round_inr,
)


def get_cost_optimization_recommendations(db: Session) -> RecommendationsResponse:
    ref_today = today_ist()
    active_subs = db.scalars(
        select(Subscription).where(Subscription.subscription_status == "Active")
    ).all()

    recs: list[OptimizationRecommendation] = []
    total_monthly_savings = Decimal("0.00")

    for s in active_subs:
        util_pct = calculate_utilization_pct(s.used_licenses, s.total_licenses)
        unused = calculate_unused_licenses(s.used_licenses, s.total_licenses)
        monthly_waste = estimated_monthly_unused_cost(
            s.subscription_cost, s.billing_cycle, s.used_licenses, s.total_licenses
        )
        renewing_soon = is_within_next_30_days(s.next_renewal_date, ref_today)

        if util_pct < Decimal("50.00") and unused > 0:
            priority = "HIGH" if renewing_soon else "MEDIUM"
            reason = (
                f"Only {util_pct}% license utilization ({s.used_licenses}/{s.total_licenses} seats used)"
                + (" and renewing within 30 days." if renewing_soon else ".")
            )
            action = (
                f"Reduce seat count by {unused} licenses before next renewal "
                f"({s.next_renewal_date.isoformat()}) to reclaim idle spend."
            )
            annual_savings = round_inr(monthly_waste * Decimal("12"))
            total_monthly_savings += monthly_waste

            recs.append(
                OptimizationRecommendation(
                    subscription_id=s.id,
                    subscription_name=s.subscription_name,
                    service_provider=s.service_provider,
                    priority=priority,  # type: ignore[arg-type]
                    reason=reason,
                    recommended_action=action,
                    utilization_pct=util_pct,
                    unused_licenses=unused,
                    estimated_monthly_savings_inr=monthly_waste,
                    estimated_annual_savings_inr=annual_savings,
                )
            )

    recs.sort(key=lambda r: (0 if r.priority == "HIGH" else 1, -r.estimated_monthly_savings_inr))
    total_monthly = round_inr(total_monthly_savings)
    total_annual = round_inr(total_monthly * Decimal("12"))

    return RecommendationsResponse(
        total_potential_monthly_savings_inr=total_monthly,
        total_potential_annual_savings_inr=total_annual,
        recommendations=recs,
    )
