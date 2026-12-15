from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.user import User
from app.schemas.common import BillingCycle, SubscriptionCategory, SubscriptionStatus
from app.schemas.subscription import (
    SubscriptionCreate,
    SubscriptionResponse,
    SubscriptionUpdate,
)
from app.services import subscription_service

router = APIRouter(prefix="/subscriptions", tags=["Subscriptions"])


@router.post("", response_model=SubscriptionResponse, status_code=status.HTTP_201_CREATED)
def create_subscription(
    payload: SubscriptionCreate,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> SubscriptionResponse:
    return subscription_service.create_subscription(db, payload)


@router.get("", response_model=list[SubscriptionResponse])
def list_subscriptions(
    status_filter: SubscriptionStatus | None = Query(default=None, alias="status"),
    category: SubscriptionCategory | None = Query(default=None),
    billing_cycle: BillingCycle | None = Query(default=None),
    search: str | None = Query(default=None, max_length=150),
    sort_by: Literal[
        "next_renewal_date", "subscription_cost", "subscription_name", "created_at"
    ] = Query(default="next_renewal_date"),
    sort_order: Literal["asc", "desc"] = Query(default="asc"),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[SubscriptionResponse]:
    return subscription_service.list_subscriptions(
        db,
        status=status_filter,
        category=category,
        billing_cycle=billing_cycle,
        search=search,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.get("/{subscription_id}", response_model=SubscriptionResponse)
def get_subscription(
    subscription_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> SubscriptionResponse:
    return subscription_service.get_subscription(db, subscription_id)


@router.patch("/{subscription_id}", response_model=SubscriptionResponse)
def update_subscription(
    subscription_id: int,
    payload: SubscriptionUpdate,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> SubscriptionResponse:
    return subscription_service.update_subscription(db, subscription_id, payload)


@router.post("/{subscription_id}/renew", response_model=SubscriptionResponse)
def renew_subscription(
    subscription_id: int,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> SubscriptionResponse:
    return subscription_service.renew_subscription(db, subscription_id)
