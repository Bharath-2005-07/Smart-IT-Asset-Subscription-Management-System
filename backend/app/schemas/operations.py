from datetime import date, datetime
from decimal import Decimal
from typing import Literal

from pydantic import BaseModel, ConfigDict, Field

UserRole = Literal["Admin", "IT Manager", "Viewer"]


class LoginRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    email: str = Field(..., min_length=5, max_length=255)
    password: str = Field(..., min_length=4, max_length=128)


class UserProfile(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    email: str
    full_name: str
    role: UserRole
    is_active: bool


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserProfile


class BudgetUpdateRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    monthly_budget_inr: Decimal = Field(..., gt=Decimal("0"))
    alert_threshold_pct: int = Field(default=85, ge=1, le=100)


class BudgetComparisonResponse(BaseModel):
    monthly_budget_inr: Decimal
    alert_threshold_pct: int
    current_monthly_spend_inr: Decimal
    variance_inr: Decimal
    budget_utilization_pct: Decimal
    near_threshold: bool
    over_budget: bool
    updated_by: str | None = None
    updated_at: datetime | None = None


class OptimizationRecommendation(BaseModel):
    subscription_id: int
    subscription_name: str
    service_provider: str
    priority: Literal["HIGH", "MEDIUM"]
    reason: str
    recommended_action: str
    utilization_pct: Decimal
    unused_licenses: int
    estimated_monthly_savings_inr: Decimal
    estimated_annual_savings_inr: Decimal


class RecommendationsResponse(BaseModel):
    total_potential_monthly_savings_inr: Decimal
    total_potential_annual_savings_inr: Decimal
    recommendations: list[OptimizationRecommendation]


class ReminderTriggerRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    recipient_email: str = Field(default="it-ops@payassured.local", min_length=5, max_length=255)


class ReminderItem(BaseModel):
    subscription_id: int
    subscription_name: str
    service_provider: str
    next_renewal_date: date
    days_until_renewal: int
    subscription_cost: Decimal
    delivery_mode: Literal["SMTP", "DRY_RUN"]


class ReminderTriggerResponse(BaseModel):
    delivery_mode: Literal["SMTP", "DRY_RUN"]
    recipient_email: str
    reminders_processed: int
    items: list[ReminderItem]
