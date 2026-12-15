from decimal import Decimal

from sqlalchemy import asc, desc, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import BusinessRuleError, ConflictError, NotFoundError
from app.models.subscription import Subscription, SubscriptionRenewal
from app.schemas.subscription import (
    SubscriptionCreate,
    SubscriptionResponse,
    SubscriptionUpdate,
)
from app.services.dates import add_billing_cycle, is_within_next_30_days, today_ist
from app.services.finance import (
    annual_equivalent_cost,
    calculate_unused_licenses,
    calculate_utilization_pct,
    estimated_monthly_unused_cost,
    monthly_equivalent_cost,
    round_inr,
)


def _to_subscription_response(
    sub: Subscription, include_renewals: bool = False
) -> SubscriptionResponse:
    ref_today = today_ist()
    cost = round_inr(sub.subscription_cost)
    is_active = sub.subscription_status == "Active"

    monthly_eq = (
        monthly_equivalent_cost(cost, sub.billing_cycle)
        if is_active
        else Decimal("0.00")
    )
    annual_eq = (
        annual_equivalent_cost(cost, sub.billing_cycle)
        if is_active
        else Decimal("0.00")
    )
    unused_count = calculate_unused_licenses(sub.used_licenses, sub.total_licenses)
    utilization_pct = calculate_utilization_pct(sub.used_licenses, sub.total_licenses)
    unused_cost = (
        estimated_monthly_unused_cost(
            cost, sub.billing_cycle, sub.used_licenses, sub.total_licenses
        )
        if is_active
        else Decimal("0.00")
    )

    return SubscriptionResponse(
        id=sub.id,
        subscription_name=sub.subscription_name,
        service_provider=sub.service_provider,
        subscription_category=sub.subscription_category,  # type: ignore[arg-type]
        subscription_cost=cost,
        billing_cycle=sub.billing_cycle,  # type: ignore[arg-type]
        subscription_start_date=sub.subscription_start_date,
        next_renewal_date=sub.next_renewal_date,
        total_licenses=sub.total_licenses,
        used_licenses=sub.used_licenses,
        unused_licenses=unused_count,
        license_utilization_pct=utilization_pct,
        is_underutilized=utilization_pct < Decimal("50.00"),
        monthly_equivalent_cost=monthly_eq,
        annual_equivalent_cost=annual_eq,
        estimated_monthly_unused_cost=unused_cost,
        renewing_soon=is_active and is_within_next_30_days(sub.next_renewal_date, ref_today),
        subscription_status=sub.subscription_status,  # type: ignore[arg-type]
        auto_renewal=sub.auto_renewal,
        notes=sub.notes,
        renewals=sub.renewals if include_renewals else [],  # type: ignore[arg-type]
        created_at=sub.created_at,
        updated_at=sub.updated_at,
    )


def list_subscriptions(
    db: Session,
    status: str | None = None,
    category: str | None = None,
    billing_cycle: str | None = None,
    search: str | None = None,
    sort_by: str = "next_renewal_date",
    sort_order: str = "asc",
) -> list[SubscriptionResponse]:
    stmt = select(Subscription)
    if status:
        stmt = stmt.where(Subscription.subscription_status == status)
    if category:
        stmt = stmt.where(Subscription.subscription_category == category)
    if billing_cycle:
        stmt = stmt.where(Subscription.billing_cycle == billing_cycle)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            Subscription.subscription_name.ilike(pattern)
            | Subscription.service_provider.ilike(pattern)
        )

    sort_columns = {
        "next_renewal_date": Subscription.next_renewal_date,
        "subscription_cost": Subscription.subscription_cost,
        "subscription_name": Subscription.subscription_name,
        "created_at": Subscription.created_at,
    }
    sort_col = sort_columns.get(sort_by, Subscription.next_renewal_date)
    order_fn = desc if sort_order.lower() == "desc" else asc
    stmt = stmt.order_by(order_fn(sort_col), asc(Subscription.id))

    subs = db.scalars(stmt).all()
    return [_to_subscription_response(s, include_renewals=False) for s in subs]


def get_subscription(db: Session, sub_pk: int) -> SubscriptionResponse:
    stmt = (
        select(Subscription)
        .options(selectinload(Subscription.renewals))
        .where(Subscription.id == sub_pk)
    )
    sub = db.scalar(stmt)
    if not sub:
        raise NotFoundError(f"Subscription with ID {sub_pk} not found")
    return _to_subscription_response(sub, include_renewals=True)


def create_subscription(db: Session, payload: SubscriptionCreate) -> SubscriptionResponse:
    sub = Subscription(
        subscription_name=payload.subscription_name,
        service_provider=payload.service_provider,
        subscription_category=payload.subscription_category,
        subscription_cost=round_inr(payload.subscription_cost),
        billing_cycle=payload.billing_cycle,
        subscription_start_date=payload.subscription_start_date,
        next_renewal_date=payload.next_renewal_date,
        total_licenses=payload.total_licenses,
        used_licenses=payload.used_licenses,
        subscription_status=payload.subscription_status,
        auto_renewal=payload.auto_renewal,
        notes=payload.notes,
    )
    db.add(sub)
    db.commit()
    return get_subscription(db, sub.id)


def update_subscription(
    db: Session, sub_pk: int, payload: SubscriptionUpdate
) -> SubscriptionResponse:
    sub = db.scalar(select(Subscription).where(Subscription.id == sub_pk))
    if not sub:
        raise NotFoundError(f"Subscription with ID {sub_pk} not found")

    effective_total = payload.total_licenses if payload.total_licenses is not None else sub.total_licenses
    effective_used = payload.used_licenses if payload.used_licenses is not None else sub.used_licenses
    if effective_used > effective_total:
        raise BusinessRuleError("Used licenses cannot exceed purchased licenses")

    effective_start = payload.subscription_start_date or sub.subscription_start_date
    effective_renewal = payload.next_renewal_date or sub.next_renewal_date
    if effective_renewal < effective_start:
        raise BusinessRuleError(
            "Next renewal date cannot be earlier than subscription start date"
        )

    if payload.subscription_name is not None:
        sub.subscription_name = payload.subscription_name
    if payload.service_provider is not None:
        sub.service_provider = payload.service_provider
    if payload.subscription_category is not None:
        sub.subscription_category = payload.subscription_category
    if payload.subscription_cost is not None:
        sub.subscription_cost = round_inr(payload.subscription_cost)
    if payload.billing_cycle is not None:
        sub.billing_cycle = payload.billing_cycle
    if payload.subscription_start_date is not None:
        sub.subscription_start_date = payload.subscription_start_date
    if payload.next_renewal_date is not None:
        sub.next_renewal_date = payload.next_renewal_date
    if payload.total_licenses is not None:
        sub.total_licenses = payload.total_licenses
    if payload.used_licenses is not None:
        sub.used_licenses = payload.used_licenses
    if payload.subscription_status is not None:
        sub.subscription_status = payload.subscription_status
    if payload.auto_renewal is not None:
        sub.auto_renewal = payload.auto_renewal
    if "notes" in payload.model_fields_set:
        sub.notes = payload.notes

    db.commit()
    return get_subscription(db, sub.id)


def renew_subscription(db: Session, sub_pk: int) -> SubscriptionResponse:
    sub = db.scalar(select(Subscription).where(Subscription.id == sub_pk).with_for_update())
    if not sub:
        raise NotFoundError(f"Subscription with ID {sub_pk} not found")

    if sub.subscription_status != "Active":
        raise ConflictError(
            f"Only Active subscriptions can be renewed (current status: '{sub.subscription_status}')."
        )

    previous_date = sub.next_renewal_date
    new_date = add_billing_cycle(previous_date, sub.billing_cycle)
    sub.next_renewal_date = new_date

    db.add(
        SubscriptionRenewal(
            subscription_id=sub.id,
            previous_renewal_date=previous_date,
            new_renewal_date=new_date,
            billing_cycle=sub.billing_cycle,
            cost_at_renewal=round_inr(sub.subscription_cost),
        )
    )
    db.commit()
    return get_subscription(db, sub.id)
