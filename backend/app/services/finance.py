from decimal import ROUND_HALF_UP, Decimal

TWO_PLACES = Decimal("0.01")


def round_inr(value: Decimal | int | float | str) -> Decimal:
    """Round any numeric value to 2 decimal places using ROUND_HALF_UP."""
    return Decimal(str(value)).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def monthly_equivalent_cost(cost: Decimal, billing_cycle: str) -> Decimal:
    """Compute monthly equivalent INR cost for a subscription."""
    cost_dec = Decimal(str(cost))
    divisors = {
        "Monthly": Decimal("1"),
        "Quarterly": Decimal("3"),
        "Half-Yearly": Decimal("6"),
        "Yearly": Decimal("12"),
    }
    if billing_cycle not in divisors:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")
    return (cost_dec / divisors[billing_cycle]).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def annual_equivalent_cost(cost: Decimal, billing_cycle: str) -> Decimal:
    """Compute annual equivalent INR cost for a subscription."""
    cost_dec = Decimal(str(cost))
    multipliers = {
        "Monthly": Decimal("12"),
        "Quarterly": Decimal("4"),
        "Half-Yearly": Decimal("2"),
        "Yearly": Decimal("1"),
    }
    if billing_cycle not in multipliers:
        raise ValueError(f"Unsupported billing cycle: {billing_cycle}")
    return (cost_dec * multipliers[billing_cycle]).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def calculate_utilization_pct(used_licenses: int, total_licenses: int) -> Decimal:
    """Compute license utilization percentage rounded to 2 decimal places."""
    if total_licenses <= 0:
        return Decimal("0.00")
    pct = (Decimal(used_licenses) / Decimal(total_licenses)) * Decimal("100")
    return pct.quantize(TWO_PLACES, rounding=ROUND_HALF_UP)


def calculate_unused_licenses(used_licenses: int, total_licenses: int) -> int:
    """Return non-negative unused license count."""
    return max(0, total_licenses - used_licenses)


def estimated_monthly_unused_cost(
    cost: Decimal, billing_cycle: str, used_licenses: int, total_licenses: int
) -> Decimal:
    """Compute estimated monthly cost of unused licenses."""
    if total_licenses <= 0:
        return Decimal("0.00")
    unused = calculate_unused_licenses(used_licenses, total_licenses)
    if unused == 0:
        return Decimal("0.00")
    monthly = monthly_equivalent_cost(cost, billing_cycle)
    ratio = Decimal(unused) / Decimal(total_licenses)
    return (monthly * ratio).quantize(TWO_PLACES, rounding=ROUND_HALF_UP)
