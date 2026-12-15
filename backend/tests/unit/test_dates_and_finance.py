from datetime import date, timedelta
from decimal import Decimal

import pytest
from fastapi import HTTPException

from app.core.security import SlidingWindowRateLimiter, hash_password, verify_password
from app.services.dates import add_billing_cycle, days_until, is_within_next_30_days, today_ist
from app.services.finance import (
    annual_equivalent_cost,
    calculate_unused_licenses,
    calculate_utilization_pct,
    estimated_monthly_unused_cost,
    monthly_equivalent_cost,
)


def test_calendar_renewal_dates_standard_and_leap_year() -> None:
    assert add_billing_cycle(date(2027, 1, 15), "Monthly") == date(2027, 2, 15)
    assert add_billing_cycle(date(2027, 1, 15), "Quarterly") == date(2027, 4, 15)
    assert add_billing_cycle(date(2027, 1, 15), "Half-Yearly") == date(2027, 7, 15)
    assert add_billing_cycle(date(2027, 1, 15), "Yearly") == date(2028, 1, 15)

    # End-of-month clamping (non-leap vs leap year)
    assert add_billing_cycle(date(2027, 1, 31), "Monthly") == date(2027, 2, 28)
    assert add_billing_cycle(date(2028, 1, 31), "Monthly") == date(2028, 2, 29)

    with pytest.raises(ValueError):
        add_billing_cycle(date(2027, 1, 15), "Weekly")


def test_within_next_30_days_ist_boundaries() -> None:
    ref = date(2026, 12, 14)
    assert is_within_next_30_days(ref, ref) is True
    assert is_within_next_30_days(ref + timedelta(days=30), ref) is True
    assert is_within_next_30_days(ref + timedelta(days=31), ref) is False
    assert is_within_next_30_days(ref - timedelta(days=1), ref) is False
    assert is_within_next_30_days(None, ref) is False
    assert days_until(ref + timedelta(days=5), ref) == 5
    assert isinstance(today_ist(), date)


def test_monthly_and_annual_equivalent_inr_precision() -> None:
    assert monthly_equivalent_cost(Decimal("10000.00"), "Monthly") == Decimal("10000.00")
    assert annual_equivalent_cost(Decimal("10000.00"), "Monthly") == Decimal("120000.00")

    assert monthly_equivalent_cost(Decimal("30000.00"), "Quarterly") == Decimal("10000.00")
    assert annual_equivalent_cost(Decimal("30000.00"), "Quarterly") == Decimal("120000.00")

    assert monthly_equivalent_cost(Decimal("36000.00"), "Half-Yearly") == Decimal("6000.00")
    assert annual_equivalent_cost(Decimal("36000.00"), "Half-Yearly") == Decimal("72000.00")

    assert monthly_equivalent_cost(Decimal("24000.00"), "Yearly") == Decimal("2000.00")
    assert annual_equivalent_cost(Decimal("24000.00"), "Yearly") == Decimal("24000.00")

    with pytest.raises(ValueError):
        annual_equivalent_cost(Decimal("100.00"), "Weekly")


def test_license_utilization_and_unused_cost() -> None:
    assert calculate_unused_licenses(12, 20) == 8
    assert calculate_utilization_pct(12, 20) == Decimal("60.00")
    assert calculate_utilization_pct(0, 0) == Decimal("0.00")
    assert estimated_monthly_unused_cost(Decimal("10000.00"), "Monthly", 12, 20) == Decimal("4000.00")
    assert estimated_monthly_unused_cost(Decimal("10000.00"), "Monthly", 20, 20) == Decimal("0.00")
    assert estimated_monthly_unused_cost(Decimal("10000.00"), "Monthly", 0, 0) == Decimal("0.00")
    assert estimated_monthly_unused_cost(Decimal("24000.00"), "Yearly", 5, 10) == Decimal("1000.00")

    with pytest.raises(ValueError):
        monthly_equivalent_cost(Decimal("100.00"), "Weekly")


def test_bcrypt_password_hashing() -> None:
    hashed = hash_password("Secret@123")
    assert hashed != "Secret@123"
    assert verify_password("Secret@123", hashed) is True
    assert verify_password("WrongPass", hashed) is False
    assert verify_password("Secret@123", "not-a-valid-hash") is False


def test_sliding_window_rate_limiter_blocks_excess_requests() -> None:
    limiter = SlidingWindowRateLimiter(max_requests=3, window_seconds=60)
    limiter.check("client-1")
    limiter.check("client-1")
    limiter.check("client-1")

    with pytest.raises(HTTPException) as exc_info:
        limiter.check("client-1")
    assert exc_info.value.status_code == 429

    # Independent key still allowed
    limiter.check("client-2")
