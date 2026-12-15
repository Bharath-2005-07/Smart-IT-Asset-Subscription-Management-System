---
name: payassured-it-asset-platform
description: >-
  Engineering standards, domain invariants, edge cases, and fallback conditions
  for the PayAssured Smart IT Asset & Subscription Management System.
---

# PayAssured Smart IT Asset & Subscription Management — Engineering Skill

This skill defines the mandatory business rules, edge cases, fallback conditions, and architectural invariants for the PayAssured IT Asset & Subscription Management platform. Every change to the backend, database, or frontend MUST satisfy these rules rather than only the happy path.

---

## 1. Timezone & Date Invariants (IST)

- **Reference Timezone**: All date-based calculations MUST use Indian Standard Time (`Asia/Kolkata`, UTC+05:30) via Python `zoneinfo.ZoneInfo("Asia/Kolkata")`. Never use naive `date.today()` or UTC `datetime.utcnow()` for business logic.
- **30-Day Window Definition**:
  - "Within the next 30 days" means `today_ist <= target_date <= today_ist + timedelta(days=30)`.
  - Past-due items (`target_date < today_ist`) are NOT counted in "within 30 days" (they are overdue, not upcoming), though they may be flagged separately in UI badges.
- **Calendar-Based Subscription Renewals**:
  - Use `dateutil.relativedelta` (`months=+1`, `months=+3`, `months=+6`, `years=+1`), NEVER fixed `timedelta(days=30/90/180/365)`.
  - End-of-month edge cases: `relativedelta` clamps naturally (e.g., `2027-01-31 + 1 month -> 2027-02-28`, `2028-01-31 + 1 month -> 2028-02-29`).

---

## 2. Monetary Precision & Currency (INR)

- **Backend**: Store all monetary values as `DECIMAL(12, 2)` in MySQL and compute in Python using `decimal.Decimal` with `ROUND_HALF_UP` quantized to `0.01`. Never use `float` for currency arithmetic.
- **Frontend**: Format all monetary values in Indian Rupees (`₹`) using `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', minimumFractionDigits: 2, maximumFractionDigits: 2 })`.
- **Recurring Expense Rules**:
  - `Monthly`: monthly = `cost`, annual = `cost * 12`
  - `Quarterly`: monthly = `cost / 3`, annual = `cost * 4`
  - `Half-Yearly`: monthly = `cost / 6`, annual = `cost * 2`
  - `Yearly`: monthly = `cost / 12`, annual = `cost`
  - **Exclusion**: Subscriptions with status `Expired` or `Cancelled` MUST be excluded from monthly/annual expense totals and unused license cost totals.
- **License Utilization & Unused Cost**:
  - `utilization_pct = (used_licenses / total_licenses) * 100` (guarded against division by zero, though `total_licenses > 0` is enforced).
  - Highlight subscriptions where `utilization_pct < 50`.
  - `unused_licenses = total_licenses - used_licenses`.
  - `estimated_monthly_unused_cost = monthly_equivalent_cost * (unused_licenses / total_licenses)` (only for `Active` subscriptions).

---

## 3. Domain State Machines & Edge-Case Guards

### Employees
- `employee_id` and `email` MUST be unique (case-insensitive email normalization `.strip().lower()`). Return `409 Conflict` with clear field info on duplicates.
- Only `Active` employees can receive new IT asset assignments (`400`/`409` if `Inactive`).
- If an employee is changed to `Inactive` while holding assets, block or require unassignment first — or clearly warn; better: block setting `Inactive` if they still have `Assigned` assets (`409 Conflict` telling the user to unassign their assets first) so data integrity is never silently broken.

### IT Assets
- Newly created assets default to `Available` status (and `assigned_employee_id = NULL`).
- `purchase_price > 0` strictly.
- `warranty_expiry_date >= purchase_date` (when `warranty_expiry_date` is provided).
- **Partial PATCH cross-validation**: When updating `purchase_date` or `warranty_expiry_date` independently via `PATCH /assets/{id}`, validate against the persisted sibling field in the DB before committing.
- **Assignment (`POST /assets/{id}/assign`)**:
  - Use a database transaction with row-level locking (`SELECT ... FOR UPDATE`) to prevent concurrent double-assignment.
  - Reject if asset is `Assigned` (`409 Conflict`), `Under Maintenance` (`409 Conflict`), or `Retired` (`409 Conflict`).
  - Reject if target employee does not exist (`404`) or is `Inactive` (`409 Conflict`).
  - Atomically set `assigned_employee_id = employee.id` and `asset_status = 'Assigned'`.
- **Unassignment (`POST /assets/{id}/unassign`)**:
  - Reject if asset is not currently `Assigned` (`409 Conflict`).
  - Atomically set `assigned_employee_id = NULL` and `asset_status = 'Available'`.
- **Manual Status Changes (`PATCH /assets/{id}`)**:
  - Cannot manually set `asset_status = 'Assigned'` without an `assigned_employee_id` (use `/assign`).
  - Cannot set `asset_status` to `Under Maintenance` or `Retired` while currently `Assigned` (`409 Conflict` — must unassign first).

### Software Subscriptions
- `subscription_cost > 0`, `total_licenses > 0`, `used_licenses >= 0`, `used_licenses <= total_licenses`.
- `next_renewal_date >= subscription_start_date`.
- **Partial PATCH cross-validation**: Updating `used_licenses` or `total_licenses` or `next_renewal_date` or `subscription_start_date` independently MUST validate against the persisted sibling value.
- **Renewal (`POST /subscriptions/{id}/renew`)**:
  - Only `Active` subscriptions can be renewed (`409 Conflict` for `Expired` or `Cancelled`).
  - Advances `next_renewal_date` using `add_billing_cycle(sub.next_renewal_date, sub.billing_cycle)`.

---

## 4. API & Frontend Fallback Conditions

- **Consistent Error Envelope**:
  ```json
  {
    "error": {
      "code": "CONFLICT",
      "message": "Human-readable explanation",
      "details": null
    }
  }
  ```
- **Invalid Resource IDs**: Non-existent IDs return `404 Not Found`; invalid path/query types return `422 Unprocessable Entity`.
- **Frontend Fallbacks**:
  - Every API-backed page MUST handle `loading` (skeletons), `error` (dismissible/retryable banner), and `empty` (clean empty-state callout) states.
  - Submit buttons MUST disable while in-flight to prevent duplicate POSTs.
  - All monetary and date inputs validate client-side before hitting the server AND surface server-side 400/409/422 messages clearly.
