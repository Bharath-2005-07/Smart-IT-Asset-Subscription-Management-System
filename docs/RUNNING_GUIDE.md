# Step-by-Step Running Guide — PayAssured IT Asset & Subscription Management

This guide provides exact commands to set up, run, and verify the application locally on **Windows (PowerShell)** or **macOS/Linux**.

---

## 1. Prerequisites
- **Python**: `3.12+` (verified on `3.14.0`)
- **Node.js**: `20+` and **npm** `10+`
- **MySQL Server**: `8.0+` running locally (or **Docker Desktop**)

---

## 2. Environment Configuration (`.env`)
1. Copy `.env.example` to `.env` at the project root (`PayAssured/.env`):
   ```powershell
   Copy-Item .env.example .env
   ```
2. Open `.env` and set your local MySQL password in `DB_PASSWORD` (special characters like `@` or `#` are handled safely via `sqlalchemy.engine.URL.create`).

---

## 3. Database Setup & Sample Data (MySQL 8.0)
Run `db/schema.sql` and `db/seed.sql` to create the `payassured_it_assets` database, 8 tables, and sample data:

```powershell
# Using MySQL CLI (enter your MySQL password when prompted)
mysql -u root -p < db/schema.sql
mysql -u root -p < db/seed.sql
```

*(Alternatively, if using `backend/.venv`, you can execute both SQL files via Python/PyMySQL using your `.env` credentials.)*

---

## 4. Start the Backend (FastAPI)

> **Important:** Always run `uvicorn` from `backend\.venv`, **not** the global `uvicorn` command, so Python finds `pydantic_settings`, `fastapi`, and `sqlalchemy`.

```powershell
cd C:\Users\bhara\Desktop\PayAssured\backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 0.0.0.0 --port 8000
```

*Or activate the virtual environment first:*
```powershell
cd C:\Users\bhara\Desktop\PayAssured\backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

- **Health Check**: `http://localhost:8000/health` → `{"status": "ok", "database": "connected"}`
- **Swagger API Docs**: `http://localhost:8000/docs`

---

## 5. Start the Frontend (React + Vite)
Open a **second terminal**:
```powershell
cd C:\Users\bhara\Desktop\PayAssured\frontend
npm install   # only needed the first time
npm run dev
```

- **Web App URL**: `http://localhost:5173`
- **Demo Accounts** (one-click buttons on the Login screen):
  - **Admin**: `admin@payassured.local` / `Admin@123`
  - **IT Manager**: `manager@payassured.local` / `Manager@123`
  - **Viewer** (Read-Only): `viewer@payassured.local` / `Viewer@123`

---

## 6. Run Automated Tests & Static Checks

### Backend (`backend/`)
```powershell
cd C:\Users\bhara\Desktop\PayAssured\backend
.\.venv\Scripts\ruff.exe check app tests
.\.venv\Scripts\mypy.exe app --ignore-missing-imports
.\.venv\Scripts\pytest.exe tests/ -v --cov=app --cov-report=term-missing
```

### Frontend (`frontend/`)
```powershell
cd C:\Users\bhara\Desktop\PayAssured\frontend
npx tsc --noEmit
npm run lint
npm test
npm run build
```

---

## 7. Run with Docker Compose (Optional One-Command Setup)
Ensure **Docker Desktop** is running, then from the project root:
```powershell
cd C:\Users\bhara\Desktop\PayAssured
docker compose up --build
```
- Frontend: `http://localhost:5173`
- Backend: `http://localhost:8000`
- MySQL 8.0: `localhost:3306` (auto-initialized from `db/schema.sql` and `db/seed.sql`)
