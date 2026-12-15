from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.common import BillingCycle, SubscriptionCategory, SubscriptionStatus


class SubscriptionCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    subscription_name: str = Field(..., min_length=2, max_length=150)
    service_provider: str = Field(..., min_length=1, max_length=150)
    subscription_category: SubscriptionCategory
    subscription_cost: Decimal = Field(..., gt=Decimal("0"))
    billing_cycle: BillingCycle
    subscription_start_date: date
    next_renewal_date: date
    total_licenses: int = Field(..., gt=0)
    used_licenses: int = Field(default=0, ge=0)
    subscription_status: SubscriptionStatus = "Active"
    auto_renewal: bool = True
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("subscription_name", "service_provider")
    @classmethod
    def strip_required(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned

    @model_validator(mode="after")
    def validate_business_bounds(self) -> "SubscriptionCreate":
        if self.used_licenses > self.total_licenses:
            raise ValueError("Used licenses cannot exceed purchased licenses")
        if self.next_renewal_date < self.subscription_start_date:
            raise ValueError("Next renewal date cannot be earlier than subscription start date")
        return self


class SubscriptionUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    subscription_name: str | None = Field(default=None, min_length=2, max_length=150)
    service_provider: str | None = Field(default=None, min_length=1, max_length=150)
    subscription_category: SubscriptionCategory | None = None
    subscription_cost: Decimal | None = Field(default=None, gt=Decimal("0"))
    billing_cycle: BillingCycle | None = None
    subscription_start_date: date | None = None
    next_renewal_date: date | None = None
    total_licenses: int | None = Field(default=None, gt=0)
    used_licenses: int | None = Field(default=None, ge=0)
    subscription_status: SubscriptionStatus | None = None
    auto_renewal: bool | None = None
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("subscription_name", "service_provider")
    @classmethod
    def strip_optional(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned


class SubscriptionRenewalItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    previous_renewal_date: date
    new_renewal_date: date
    billing_cycle: BillingCycle
    cost_at_renewal: Decimal
    renewed_at: datetime


class SubscriptionResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    subscription_name: str
    service_provider: str
    subscription_category: SubscriptionCategory
    subscription_cost: Decimal
    billing_cycle: BillingCycle
    subscription_start_date: date
    next_renewal_date: date
    total_licenses: int
    used_licenses: int
    unused_licenses: int
    license_utilization_pct: Decimal
    is_underutilized: bool
    monthly_equivalent_cost: Decimal
    annual_equivalent_cost: Decimal
    estimated_monthly_unused_cost: Decimal
    renewing_soon: bool = False
    subscription_status: SubscriptionStatus
    auto_renewal: bool
    notes: str | None
    renewals: list[SubscriptionRenewalItem] = []
    created_at: datetime
    updated_at: datetime
