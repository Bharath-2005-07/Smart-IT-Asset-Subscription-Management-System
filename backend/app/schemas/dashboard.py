from datetime import date
from decimal import Decimal

from pydantic import BaseModel


class DashboardSummaryResponse(BaseModel):
    as_of_date_ist: date
    total_it_assets: int
    assigned_assets: int
    available_assets: int
    under_maintenance_assets: int
    retired_assets: int
    total_it_asset_purchase_value: Decimal
    active_software_subscriptions: int
    estimated_monthly_subscription_expenses: Decimal
    estimated_annual_subscription_expenses: Decimal
    subscriptions_renewing_within_30_days: int
    assets_with_warranty_expiring_within_30_days: int
    total_unused_software_licenses: int
    estimated_monthly_unused_license_cost: Decimal


class CategoryExpenseItem(BaseModel):
    category: str
    monthly_cost: Decimal
    annual_cost: Decimal
    subscription_count: int


class ProviderExpenseItem(BaseModel):
    provider: str
    monthly_cost: Decimal
    annual_cost: Decimal
    subscription_count: int


class AssetDistributionItem(BaseModel):
    label: str
    count: int
    total_value: Decimal


class LicenseUtilizationItem(BaseModel):
    id: int
    subscription_name: str
    service_provider: str
    total_licenses: int
    used_licenses: int
    unused_licenses: int
    utilization_pct: Decimal
    is_underutilized: bool
    estimated_monthly_unused_cost: Decimal


class DashboardExpensesResponse(BaseModel):
    expenses_by_category: list[CategoryExpenseItem]
    expenses_by_provider: list[ProviderExpenseItem]
    assets_by_category: list[AssetDistributionItem]
    assets_by_status: list[AssetDistributionItem]
    license_utilization: list[LicenseUtilizationItem]


class UpcomingRenewalItem(BaseModel):
    id: int
    subscription_name: str
    service_provider: str
    subscription_category: str
    billing_cycle: str
    subscription_cost: Decimal
    monthly_equivalent_cost: Decimal
    next_renewal_date: date
    days_remaining: int
    auto_renewal: bool


class ExpiringWarrantyItem(BaseModel):
    id: int
    asset_code: str
    asset_name: str
    asset_category: str
    brand: str
    asset_status: str
    assigned_employee_name: str | None
    warranty_expiry_date: date
    days_remaining: int


class DashboardUpcomingResponse(BaseModel):
    as_of_date_ist: date
    upcoming_renewals: list[UpcomingRenewalItem]
    expiring_warranties: list[ExpiringWarrantyItem]
