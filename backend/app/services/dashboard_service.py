from collections import defaultdict
from decimal import Decimal

from sqlalchemy import select
from sqlalchemy.orm import Session, selectinload

from app.models.asset import Asset
from app.models.subscription import Subscription
from app.schemas.dashboard import (
    AssetDistributionItem,
    CategoryExpenseItem,
    DashboardExpensesResponse,
    DashboardSummaryResponse,
    DashboardUpcomingResponse,
    ExpiringWarrantyItem,
    LicenseUtilizationItem,
    ProviderExpenseItem,
    UpcomingRenewalItem,
)
from app.services.dates import days_until, is_within_next_30_days, today_ist
from app.services.finance import (
    annual_equivalent_cost,
    calculate_unused_licenses,
    calculate_utilization_pct,
    estimated_monthly_unused_cost,
    monthly_equivalent_cost,
    round_inr,
)


def get_dashboard_summary(db: Session) -> DashboardSummaryResponse:
    ref_today = today_ist()
    assets = db.scalars(select(Asset)).all()
    subscriptions = db.scalars(select(Subscription)).all()

    total_assets = len(assets)
    assigned_assets = sum(1 for a in assets if a.asset_status == "Assigned")
    available_assets = sum(1 for a in assets if a.asset_status == "Available")
    maintenance_assets = sum(1 for a in assets if a.asset_status == "Under Maintenance")
    retired_assets = sum(1 for a in assets if a.asset_status == "Retired")

    total_asset_value = sum(
        (round_inr(a.purchase_price) for a in assets),
        start=Decimal("0.00"),
    )

    expiring_warranties_count = sum(
        1
        for a in assets
        if a.asset_status != "Retired" and is_within_next_30_days(a.warranty_expiry_date, ref_today)
    )

    active_subs = [s for s in subscriptions if s.subscription_status == "Active"]
    monthly_total = sum(
        (monthly_equivalent_cost(s.subscription_cost, s.billing_cycle) for s in active_subs),
        start=Decimal("0.00"),
    )
    annual_total = sum(
        (annual_equivalent_cost(s.subscription_cost, s.billing_cycle) for s in active_subs),
        start=Decimal("0.00"),
    )
    renewing_soon_count = sum(
        1 for s in active_subs if is_within_next_30_days(s.next_renewal_date, ref_today)
    )
    total_unused_licenses = sum(
        calculate_unused_licenses(s.used_licenses, s.total_licenses) for s in active_subs
    )
    unused_license_cost = sum(
        (
            estimated_monthly_unused_cost(
                s.subscription_cost, s.billing_cycle, s.used_licenses, s.total_licenses
            )
            for s in active_subs
        ),
        start=Decimal("0.00"),
    )

    return DashboardSummaryResponse(
        as_of_date_ist=ref_today,
        total_it_assets=total_assets,
        assigned_assets=assigned_assets,
        available_assets=available_assets,
        under_maintenance_assets=maintenance_assets,
        retired_assets=retired_assets,
        total_it_asset_purchase_value=round_inr(total_asset_value),
        active_software_subscriptions=len(active_subs),
        estimated_monthly_subscription_expenses=round_inr(monthly_total),
        estimated_annual_subscription_expenses=round_inr(annual_total),
        subscriptions_renewing_within_30_days=renewing_soon_count,
        assets_with_warranty_expiring_within_30_days=expiring_warranties_count,
        total_unused_software_licenses=total_unused_licenses,
        estimated_monthly_unused_license_cost=round_inr(unused_license_cost),
    )


def get_dashboard_expenses(db: Session) -> DashboardExpensesResponse:
    assets = db.scalars(select(Asset)).all()
    active_subs = db.scalars(
        select(Subscription).where(Subscription.subscription_status == "Active")
    ).all()

    cat_map: dict[str, dict] = defaultdict(
        lambda: {"monthly": Decimal("0.00"), "annual": Decimal("0.00"), "count": 0}
    )
    prov_map: dict[str, dict] = defaultdict(
        lambda: {"monthly": Decimal("0.00"), "annual": Decimal("0.00"), "count": 0}
    )

    utilization_list: list[LicenseUtilizationItem] = []

    for s in active_subs:
        m_cost = monthly_equivalent_cost(s.subscription_cost, s.billing_cycle)
        a_cost = annual_equivalent_cost(s.subscription_cost, s.billing_cycle)

        cat_map[s.subscription_category]["monthly"] += m_cost
        cat_map[s.subscription_category]["annual"] += a_cost
        cat_map[s.subscription_category]["count"] += 1

        prov_map[s.service_provider]["monthly"] += m_cost
        prov_map[s.service_provider]["annual"] += a_cost
        prov_map[s.service_provider]["count"] += 1

        util_pct = calculate_utilization_pct(s.used_licenses, s.total_licenses)
        unused_cnt = calculate_unused_licenses(s.used_licenses, s.total_licenses)
        unused_cost = estimated_monthly_unused_cost(
            s.subscription_cost, s.billing_cycle, s.used_licenses, s.total_licenses
        )
        utilization_list.append(
            LicenseUtilizationItem(
                id=s.id,
                subscription_name=s.subscription_name,
                service_provider=s.service_provider,
                total_licenses=s.total_licenses,
                used_licenses=s.used_licenses,
                unused_licenses=unused_cnt,
                utilization_pct=util_pct,
                is_underutilized=util_pct < Decimal("50.00"),
                estimated_monthly_unused_cost=unused_cost,
            )
        )

    asset_cat_map: dict[str, dict] = defaultdict(lambda: {"count": 0, "value": Decimal("0.00")})
    asset_status_map: dict[str, dict] = defaultdict(lambda: {"count": 0, "value": Decimal("0.00")})

    for a in assets:
        price = round_inr(a.purchase_price)
        asset_cat_map[a.asset_category]["count"] += 1
        asset_cat_map[a.asset_category]["value"] += price
        asset_status_map[a.asset_status]["count"] += 1
        asset_status_map[a.asset_status]["value"] += price

    expenses_by_category = [
        CategoryExpenseItem(
            category=cat,
            monthly_cost=round_inr(vals["monthly"]),
            annual_cost=round_inr(vals["annual"]),
            subscription_count=vals["count"],
        )
        for cat, vals in sorted(cat_map.items(), key=lambda x: x[1]["monthly"], reverse=True)
    ]

    expenses_by_provider = [
        ProviderExpenseItem(
            provider=prov,
            monthly_cost=round_inr(vals["monthly"]),
            annual_cost=round_inr(vals["annual"]),
            subscription_count=vals["count"],
        )
        for prov, vals in sorted(prov_map.items(), key=lambda x: x[1]["monthly"], reverse=True)
    ]

    assets_by_category = [
        AssetDistributionItem(
            label=label, count=vals["count"], total_value=round_inr(vals["value"])
        )
        for label, vals in sorted(asset_cat_map.items(), key=lambda x: x[1]["count"], reverse=True)
    ]

    assets_by_status = [
        AssetDistributionItem(
            label=label, count=vals["count"], total_value=round_inr(vals["value"])
        )
        for label, vals in sorted(asset_status_map.items(), key=lambda x: x[1]["count"], reverse=True)
    ]

    utilization_list.sort(key=lambda item: item.utilization_pct)

    return DashboardExpensesResponse(
        expenses_by_category=expenses_by_category,
        expenses_by_provider=expenses_by_provider,
        assets_by_category=assets_by_category,
        assets_by_status=assets_by_status,
        license_utilization=utilization_list,
    )


def get_dashboard_upcoming(db: Session) -> DashboardUpcomingResponse:
    ref_today = today_ist()

    active_subs = db.scalars(
        select(Subscription)
        .where(Subscription.subscription_status == "Active")
        .order_by(Subscription.next_renewal_date.asc())
    ).all()

    upcoming_renewals = [
        UpcomingRenewalItem(
            id=s.id,
            subscription_name=s.subscription_name,
            service_provider=s.service_provider,
            subscription_category=s.subscription_category,
            billing_cycle=s.billing_cycle,
            subscription_cost=round_inr(s.subscription_cost),
            monthly_equivalent_cost=monthly_equivalent_cost(s.subscription_cost, s.billing_cycle),
            next_renewal_date=s.next_renewal_date,
            days_remaining=days_until(s.next_renewal_date, ref_today),
            auto_renewal=s.auto_renewal,
        )
        for s in active_subs
        if is_within_next_30_days(s.next_renewal_date, ref_today)
    ]

    assets = db.scalars(
        select(Asset)
        .options(selectinload(Asset.assigned_employee))
        .where(Asset.asset_status != "Retired", Asset.warranty_expiry_date.is_not(None))
        .order_by(Asset.warranty_expiry_date.asc())
    ).all()

    expiring_warranties = [
        ExpiringWarrantyItem(
            id=a.id,
            asset_code=a.asset_code,
            asset_name=a.asset_name,
            asset_category=a.asset_category,
            brand=a.brand,
            asset_status=a.asset_status,
            assigned_employee_name=a.assigned_employee.employee_name if a.assigned_employee else None,
            warranty_expiry_date=a.warranty_expiry_date,  # type: ignore[arg-type]
            days_remaining=days_until(a.warranty_expiry_date, ref_today),  # type: ignore[arg-type]
        )
        for a in assets
        if is_within_next_30_days(a.warranty_expiry_date, ref_today)
    ]

    return DashboardUpcomingResponse(
        as_of_date_ist=ref_today,
        upcoming_renewals=upcoming_renewals,
        expiring_warranties=expiring_warranties,
    )
