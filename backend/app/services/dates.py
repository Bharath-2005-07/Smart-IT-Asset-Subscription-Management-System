from datetime import date, datetime, timedelta
from zoneinfo import ZoneInfo

from dateutil.relativedelta import relativedelta

IST_ZONE = ZoneInfo("Asia/Kolkata")


def today_ist() -> date:
    """Return the current calendar date in Indian Standard Time (Asia/Kolkata)."""
    return datetime.now(IST_ZONE).date()


def add_billing_cycle(current_date: date, billing_cycle: str) -> date:
    """Advance a date by one billing cycle using calendar-based arithmetic."""
    if billing_cycle == "Monthly":
        return current_date + relativedelta(months=+1)
    if billing_cycle == "Quarterly":
        return current_date + relativedelta(months=+3)
    if billing_cycle == "Half-Yearly":
        return current_date + relativedelta(months=+6)
    if billing_cycle == "Yearly":
        return current_date + relativedelta(years=+1)
    raise ValueError(f"Unsupported billing cycle: {billing_cycle}")


def is_within_next_30_days(target_date: date | None, reference_date: date | None = None) -> bool:
    """Check if target_date falls in [reference_date, reference_date + 30 days] inclusive (IST)."""
    if target_date is None:
        return False
    ref = reference_date or today_ist()
    end = ref + timedelta(days=30)
    return ref <= target_date <= end


def days_until(target_date: date, reference_date: date | None = None) -> int:
    """Return signed day difference from reference_date (IST) to target_date."""
    ref = reference_date or today_ist()
    return (target_date - ref).days
