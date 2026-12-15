# System Architecture & End-to-End Working — PayAssured IT Asset & Subscription Management

## 1. High-Level Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Frontend (React 18 + TypeScript + Vite + Tailwind)"]
        UI["Pages: Dashboard, Employees, Assets, Subscriptions, Login"]
        AuthCtx["AuthContext (JWT + RBAC: Admin / IT Manager / Viewer)"]
        ApiClient["Typed REST Client (src/api/client.ts)"]
        UI --> AuthCtx --> ApiClient
    end

    subgraph Backend["Backend (Python FastAPI + Pydantic v2)"]
        MW["Middleware: CORS + Rate Limiter + 1MB Limit + Security Headers"]
        Routers["REST Routers: /auth, /employees, /assets, /subscriptions, /dashboard, /budget"]
        RBAC["Security: HS256 JWT + bcrypt + require_roles()"]
        Services["Services: Dates (IST), Finance (Decimal), Asset/Sub/Employee Logic, Recommendations, Reminders"]
        MW --> Routers --> RBAC --> Services
    end

    subgraph DB["Relational Database (MySQL 8.0 InnoDB)"]
        CoreTables["Core Tables: employees, assets, subscriptions"]
        BonusTables["Audit & Ops Tables: asset_history, subscription_renewals, users, technology_budgets, reminder_logs"]
    end

    ApiClient -->|"HTTP JSON + Bearer JWT"| MW
    Services -->|"SQLAlchemy 2.0 + PyMySQL (URL.create & Row Locking)"| DB
```

---

## 2. Component-by-Component Explanation

### A. Frontend Layer (`/frontend`)
- **Typed REST Client** (`src/api/client.ts`): Centralizes all `fetch` calls to `VITE_API_BASE_URL`, injects `Authorization: Bearer <token>` from `localStorage`, enforces a 15-second `AbortController` timeout, and normalizes backend error envelopes (`{"error": {"code", "message", "details"}}`).
- **Authentication & RBAC Context** (`src/context/AuthContext.tsx`): Validates the stored JWT on startup via `GET /auth/me`, exposes `canWrite` (`Admin` / `IT Manager`) and `isAdmin` (`Admin`), and hides/blocks write controls for `Viewer` users across all pages.
- **Formatting & Export** (`src/utils/format.ts`): Formats all currency in Indian Rupees (`₹`) using `Intl.NumberFormat('en-IN')`, formats dates in Indian locale, and generates client-side CSV exports.
- **Interactive UI** (`src/pages/`): 8 mandatory pages + `LoginPage`, Recharts visualizations, Asset QR tag modal (`qrcode.react`), loading skeletons, error retry banners, and toast notifications.

### B. Backend Layer (`/backend`)
- **Configuration & Safe SQL Connection** (`app/core/config.py`, `app/core/database.py`):
  - Uses `sqlalchemy.engine.URL.create(...)` from `DB_USER`, `DB_PASSWORD`, `DB_HOST`, `DB_PORT`, and `DB_NAME` so passwords containing special characters (like `@`) connect cleanly without manual URL-encoding.
  - Uses `pool_pre_ping=True` and dependency-injected `SessionLocal` (`get_db()`) to ensure connections never leak or go stale.
- **Security & Middleware** (`app/core/security.py`, `app/main.py`):
  - **Authentication**: `bcrypt` password hashing + `HS256` JWT Bearer tokens.
  - **RBAC**: `require_roles("Admin", "IT Manager")` guards all write/mutation endpoints; `require_roles("Admin")` guards `PUT /budget`.
  - **Hardening**: Sliding-window rate limiter (`SlidingWindowRateLimiter`), 1 MB payload limit, `Cache-Control: no-store` on `/auth/*`, strict CORS allowlist, and security headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- **Business Logic Services** (`app/services/`):
  - `dates.py`: Enforces Indian Standard Time (`Asia/Kolkata`) via `zoneinfo.ZoneInfo` and calendar-based subscription renewals via `dateutil.relativedelta`.
  - `finance.py`: Computes monthly/annual equivalent costs, license utilization %, and estimated monthly unused license cost using Python `decimal.Decimal` (`ROUND_HALF_UP`).
  - `recommendations.py` & `reminders.py`: Identifies underutilized (`< 50%`) active subscriptions for cost savings and dispatches/previews 30-day renewal reminders (SMTP with safe `DRY_RUN` fallback).

### C. Database Layer (`/db`)
- **8 MySQL 8.0 InnoDB Tables** (`db/schema.sql`):
  - Core: `employees`, `assets` (FK → `employees.id` with `ON DELETE RESTRICT`), `subscriptions`.
  - Audit & Operations: `asset_history`, `subscription_renewals`, `users`, `technology_budgets`, `reminder_logs`.
  - Enforces `DECIMAL(12,2)` for INR accuracy, `UNIQUE` constraints, `CHECK` constraints (`purchase_price > 0`, `used_licenses <= total_licenses`, `warranty_expiry_date >= purchase_date`), and indexes on filtered columns.

---

## 3. Key End-to-End Workflows

### Asset Assignment Sequence (Concurrency-Safe)
```mermaid
sequenceDiagram
    participant U as User (Admin / IT Manager)
    participant FE as React AssetDetailPage
    participant API as FastAPI /assets/{id}/assign
    participant DB as MySQL 8.0

    U->>FE: Select Active Employee & Click Assign
    FE->>API: POST /assets/{id}/assign (Bearer JWT)
    API->>DB: SELECT * FROM assets WHERE id=? FOR UPDATE
    API->>API: Verify asset is Available & employee is Active
    API->>DB: UPDATE assets SET status='Assigned', assigned_employee_id=?
    API->>DB: INSERT INTO asset_history (action='ASSIGNED')
    DB-->>API: COMMIT
    API-->>FE: 200 OK (Updated Asset + History)
    FE-->>U: Success Toast + Updated Status Badge
```

### Subscription Renewal & Financial Calculation
1. When `POST /subscriptions/{id}/renew` is called on an `Active` subscription (`Expired`/`Cancelled` return `409 Conflict`), `add_billing_cycle()` advances `next_renewal_date` using `relativedelta` (`+1m`, `+3m`, `+6m`, `+1y`), clamping end-of-month dates cleanly (e.g., `2027-01-31 → 2027-02-28`).
2. Dashboard aggregations (`GET /dashboard/summary`, `GET /dashboard/expenses`, `GET /dashboard/upcoming-renewals`) dynamically query MySQL, exclude `Expired` and `Cancelled` subscriptions from active spend, and evaluate 30-day windows against `today_ist()`.
