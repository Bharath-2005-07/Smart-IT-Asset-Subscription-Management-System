# PayAssured – Smart IT Asset & Subscription Management System

An internal enterprise technology management platform built for **PayAssured** to centralize employee directory management, company-owned IT asset lifecycles, software & cloud subscription tracking, INR recurring spend analytics, license utilization, and renewal governance.

---

## Features Implemented

### Core Modules
- **Employee Management**: Create, search, filter by department/status, and edit employees with unique `employee_id` and `email` enforcement. Inactive employees are blocked from receiving IT asset assignments, and employees holding assigned assets cannot be marked Inactive until unassigned.
- **IT Asset Management**: Register, filter (category, status, assigned employee), search (name, asset ID, serial number), sort (purchase price/date), update notes/status, and atomically assign/unassign assets using database row-level locking (`SELECT ... FOR UPDATE`).
- **Software Subscription Management**: Track recurring SaaS, cloud, AI API, and domain subscriptions; monitor license utilization (highlighting `< 50%` utilization); calculate monthly/annual equivalent INR spend; and perform calendar-accurate renewals (`relativedelta`).
- **Technology Management Dashboard**: 12 dynamic KPI summary cards, interactive Recharts visualizations (Category Spend, Asset Status Distribution, Provider Spend, License Utilization), Upcoming Renewals (`≤ 30 days` IST), and Expiring Warranties (`≤ 30 days` IST).

### Bonus & Security Features
- **JWT Authentication & Role-Based Access Control (RBAC)**: `Admin`, `IT Manager`, and `Viewer` roles with `bcrypt` password hashing, `HS256` JWT tokens, and one-click Demo Sign-In buttons on the login page.
- **Monthly Tech Budget vs Actual Spend**: Configurable monthly INR budget cap and alert threshold (`GET /budget`, Admin-only `PUT /budget`).
- **Cost Optimization Recommendations**: Dynamic engine identifying underutilized (`< 50%`) active subscriptions and quantifying potential monthly & annual INR savings (`GET /dashboard/recommendations`).
- **Renewal Email Reminders**: SMTP-enabled reminder dispatcher with automatic safe `DRY_RUN` fallback (`POST /dashboard/send-renewal-reminders`).
- **Audit Trails**: `asset_history` (assignment/status timeline) and `subscription_renewals` history tables.
- **CSV Export & Asset QR Tags**: One-click CSV export for Assets and Subscriptions, plus scannable QR tag modal on Asset Detail pages.
- **Security Hardening**: Sliding-window rate limiting, 1 MB request payload limit, `Cache-Control: no-store` on `/auth/*`, strict CORS allowlist, and security response headers (`X-Content-Type-Options`, `X-Frame-Options`, `Referrer-Policy`, `Permissions-Policy`).
- **Docker, Postman & CI/CD**: `docker-compose.yml`, Postman collection with automated `pm.test` assertions, and GitHub Actions CI workflow.

---

## Technology Stack

| Layer | Technology |
| :--- | :--- |
| **Frontend** | React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React, `qrcode.react` |
| **Backend** | Python 3.12+, FastAPI, Pydantic v2, SQLAlchemy 2.0, PyMySQL, PyJWT, bcrypt, `python-dateutil` |
| **Database** | MySQL 8.0+ (`DECIMAL(12,2)` for INR precision, `InnoDB`, foreign keys & check constraints) |
| **Testing & QA** | Pytest, HTTPX, Ruff, Mypy (Backend) • Vitest, React Testing Library, TypeScript (Frontend) |
| **DevOps** | Docker, Docker Compose, GitHub Actions CI, Postman |

---

## Project Structure

```text
PayAssured/
├── .github/workflows/ci.yml        # Automated CI pipeline (lint, typecheck, unit/integration tests, build)
├── backend/
│   ├── app/
│   │   ├── core/                   # Config, SQLAlchemy DB engine, exceptions, JWT/RBAC & rate limiter
│   │   ├── models/                 # SQLAlchemy ORM models (employees, assets, subscriptions, users, budgets)
│   │   ├── routers/                # FastAPI REST endpoints
│   │   ├── schemas/                # Pydantic v2 request/response validation schemas
│   │   ├── services/               # Business logic (IST dates, INR finance, recommendations, reminders)
│   │   └── main.py                 # FastAPI app, CORS, security middleware
│   ├── tests/
│   │   ├── unit/                   # IST date math, INR Decimal precision, bcrypt unit tests
│   │   └── integration/            # End-to-end API, RBAC, and edge-case integration tests
│   ├── Dockerfile
│   ├── pyproject.toml
│   └── requirements.txt
├── db/
│   ├── schema.sql                  # MySQL 8.0 relational schema + constraints + indexes
│   └── seed.sql                    # Sample data (6 employees, 12 assets, 9 subscriptions, 3 RBAC users)
├── docs/
│   ├── ARCHITECTURE_AND_WORKFLOW.md # System architecture diagram & end-to-end workflows
│   ├── BUG_TRACKER.md              # Resolved issues & verification log
│   ├── RUNNING_GUIDE.md            # Step-by-step local & Docker setup instructions
│   └── TEST_RESULTS.md             # Consolidated Newman, Pytest, Vitest, Lint & Build report
├── frontend/
│   ├── src/
│   │   ├── __tests__/              # Vitest functional & RBAC UI tests
│   │   ├── api/client.ts           # Typed REST client with Bearer auth & timeout handling
│   │   ├── components/             # Layout, Toast, Badge, Skeleton/Error/Empty states
│   │   ├── context/AuthContext.tsx # JWT auth & RBAC state provider
│   │   ├── pages/                  # Login, Dashboard, Employees, Assets, Subscriptions pages
│   │   ├── types/                  # TypeScript domain interfaces
│   │   └── utils/format.ts         # INR currency & IST date formatters + CSV export
│   ├── Dockerfile
│   ├── eslint.config.js
│   ├── nginx.conf
│   ├── vercel.json
│   ├── vitest.config.ts
│   └── package.json
├── postman/
│   └── PayAssured_IT_Asset_API.postman_collection.json
├── screenshots/                    # UI screenshots
├── .env.example
├── .gitignore
├── docker-compose.yml
├── render.yaml
└── README.md
```

---

## Prerequisites

- **Python** `3.12+`
- **Node.js** `20+` and **npm** `10+`
- **MySQL Server** `8.0+` (or **Docker Desktop** for containerized setup)

---

## Environment Variable Configuration

Copy `.env.example` to `.env` at the project root and update your credentials:

| Variable | Description | Example |
| :--- | :--- | :--- |
| `DB_HOST` | MySQL host | `localhost` |
| `DB_PORT` | MySQL port | `3306` |
| `DB_USER` | MySQL username | `root` |
| `DB_PASSWORD` | MySQL password (special characters supported safely) | `your_mysql_password` |
| `DB_NAME` | Database name | `payassured_it_assets` |
| `DATABASE_URL` | Full SQLAlchemy connection string (used in cloud/SQLite) | `mysql+pymysql://root:pwd@localhost:3306/payassured_it_assets` |
| `CORS_ORIGINS` | Comma-separated allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `JWT_SECRET_KEY` | Secret key for signing JWT tokens | `change-in-production` |
| `JWT_EXPIRE_MINUTES` | Token lifetime in minutes | `480` |
| `SMTP_HOST` / `PORT` / `USER` / `PASSWORD` | Optional SMTP credentials for renewal emails (falls back to `DRY_RUN` if empty) | `""` |
| `VITE_API_BASE_URL` | Backend base URL for Vite frontend | `http://localhost:8000` |

---

## Database & Sample Data Setup

```powershell
# Using MySQL CLI (replace <user> with your MySQL username)
mysql -u <user> -p < db/schema.sql
mysql -u <user> -p < db/seed.sql
```

**Seeded Demo Accounts** (also available as one-click buttons on the Login page):
- **Admin**: `admin@payassured.local` / `Admin@123` (Full access + Budget configuration)
- **IT Manager**: `manager@payassured.local` / `Manager@123` (Create/Edit/Assign/Renew)
- **Viewer**: `viewer@payassured.local` / `Viewer@123` (Read-only dashboard & reports)

**Additional Tables Design Decisions**: Beyond the 3 core tables (`employees`, `assets`, `subscriptions`), `db/schema.sql` introduces `asset_history` and `subscription_renewals` for immutable audit trails, `users` for JWT/RBAC enforcement, `technology_budgets` for monthly INR spend caps, and `reminder_logs` for tracking SMTP/Dry-Run renewal notifications.

---

## Backend Setup Instructions

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
```
- Swagger UI: `http://localhost:8000/docs`
- Health Check: `http://localhost:8000/health`

---

## Frontend Setup Instructions

```powershell
cd frontend
npm install
npm run dev
```
- Application URL: `http://localhost:5173`

---

## Quick Start with Docker Compose

```bash
docker compose up --build
```
This automatically starts **MySQL 8.0** (initializing `schema.sql` + `seed.sql`), **FastAPI** on `:8000`, and **React/Nginx** on `:5173`.

---

## API Endpoint Documentation

All endpoints except `/health` and `/auth/login` require `Authorization: Bearer <token>`.

| Module | Method & Path | Description |
| :--- | :--- | :--- |
| **System** | `GET /health` | Database connectivity & service health check |
| **Auth** | `POST /auth/login` | Authenticate user and issue JWT |
| | `GET /auth/me` | Return current authenticated user profile |
| **Employees** | `POST /employees` | Create employee (unique ID & email) |
| | `GET /employees` | List employees (`?department=&employment_status=&search=`) |
| | `GET /employees/{id}` | Get employee details & assigned assets |
| | `PATCH /employees/{id}` | Update employee details |
| **IT Assets** | `POST /assets` | Register IT asset (defaults to `Available`) |
| | `GET /assets` | List assets (`?category=&status=&assigned_employee_id=&search=&sort_by=&sort_order=`) |
| | `GET /assets/{id}` | Get asset details & audit history |
| | `PATCH /assets/{id}` | Update asset details/status |
| | `POST /assets/{id}/assign` | Assign `Available` asset to `Active` employee |
| | `POST /assets/{id}/unassign` | Unassign asset and return status to `Available` |
| **Subscriptions** | `POST /subscriptions` | Register subscription |
| | `GET /subscriptions` | List subscriptions (`?status=&category=&billing_cycle=&search=`) |
| | `GET /subscriptions/{id}` | Get subscription details & renewal history |
| | `PATCH /subscriptions/{id}` | Update subscription details & license usage |
| | `POST /subscriptions/{id}/renew` | Renew `Active` subscription using calendar-based `relativedelta` |
| **Dashboard** | `GET /dashboard/summary` | 12 consolidated KPI metrics (IST clock) |
| | `GET /dashboard/expenses` | Spend by category/provider, asset distributions, license utilization |
| | `GET /dashboard/upcoming-renewals` | Renewals & warranties due within next 30 days (IST) |
| | `GET /dashboard/recommendations` | Underutilized (`<50%`) subscription savings recommendations |
| | `POST /dashboard/send-renewal-reminders` | Dispatch or dry-run preview renewal reminders |
| **Budget** | `GET /budget` | Monthly budget vs actual active spend |
| | `PUT /budget` | Update monthly budget & threshold (`Admin` only) |

---

## Business Logic Explanation

- **INR Decimal Precision**: All monetary values use MySQL `DECIMAL(12,2)` and Python `decimal.Decimal` with `ROUND_HALF_UP`.
- **Recurring Expense Normalization** (Active subscriptions only; `Expired`/`Cancelled` excluded):
  - `Monthly`: Monthly = `cost`, Annual = `cost × 12`
  - `Quarterly`: Monthly = `cost / 3`, Annual = `cost × 4`
  - `Half-Yearly`: Monthly = `cost / 6`, Annual = `cost × 2`
  - `Yearly`: Monthly = `cost / 12`, Annual = `cost`
- **License Utilization & Unused Cost**:
  - `Utilization (%) = (Used Licenses / Purchased Licenses) × 100` (flagged when `< 50%`).
  - `Estimated Monthly Unused Cost = Monthly Equivalent Cost × (Unused Licenses / Purchased Licenses)`.
- **Calendar-Based Renewals & IST Clock**:
  - Renewals use `dateutil.relativedelta` (`+1m`, `+3m`, `+6m`, `+1y`) so end-of-month dates clamp accurately (e.g., `31 Jan 2027 → 28 Feb 2027`).
  - All 30-day upcoming renewal and warranty windows are evaluated against `Asia/Kolkata` (`IST`).

---

## Automated Testing & Postman

See [docs/TEST_RESULTS.md](./docs/TEST_RESULTS.md) for the full verified test report (**28/28** Postman/Newman assertions, **10/10** Pytest with 89% coverage, **7/7** Vitest, `ruff`, `mypy`, `eslint`, and `tsc`).

```powershell
# Backend lint, typecheck & pytest (Unit + Integration)
cd backend
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\mypy.exe app --ignore-missing-imports
.\.venv\Scripts\pytest.exe tests/ -v --cov=app --cov-report=term-missing

# Frontend typecheck, lint, Vitest & production build
cd frontend
npx tsc --noEmit
npm run lint
npm test
npm run build
```

Import `postman/PayAssured_IT_Asset_API.postman_collection.json` into Postman (or run via `newman run`) to execute the automated API test suite.

---

## Free-Tier Cloud Deployment Guide

1. **Database (Free)**: Provision a free managed MySQL database on **Aiven** or **TiDB Cloud Serverless**, and execute `db/schema.sql` and `db/seed.sql`.
2. **Backend (Free)**: Deploy the `backend/` service on **Render** using the included `render.yaml` (`DATABASE_URL`, `JWT_SECRET_KEY`, `CORS_ORIGINS`).
3. **Frontend (Free)**: Deploy `frontend/` on **Vercel** (uses `frontend/vercel.json` for SPA routing) with `VITE_API_BASE_URL` pointing to your Render backend URL.

---

## Known Limitations

- Rate limiting uses an in-memory sliding window per process; for multi-worker horizontal scaling in production, replace with a Redis-backed limiter.
- Email reminders operate in `DRY_RUN` mode unless valid SMTP credentials are supplied in `.env`.

---

## Future Roadmap (Production AWS & Jenkins Scaling)

- **AWS Infrastructure**: Migrate database to **Amazon RDS (MySQL 8.0)**, store container images in **Amazon ECR**, and deploy `backend/` + `frontend/` containers on **AWS ECS (Fargate)** or **EC2** behind an Application Load Balancer with HTTPS (ACM).
- **Jenkins CD Pipeline**: Add a `Jenkinsfile` alongside GitHub Actions to automate container builds, security scans, ECR pushes, and zero-downtime AWS rollouts.
- **Distributed Rate Limiting**: Replace the in-memory sliding-window limiter with **Redis** for multi-instance API scaling.
