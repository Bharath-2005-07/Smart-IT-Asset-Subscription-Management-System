from fastapi import FastAPI, HTTPException, Request, Response, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from sqlalchemy import text

from app.core.config import get_settings
from app.core.database import engine
from app.core.exceptions import register_exception_handlers
from app.core.security import SlidingWindowRateLimiter
from app.routers import assets, auth, budget, dashboard, employees, subscriptions

settings = get_settings()

app = FastAPI(
    title=settings.app_name,
    version="1.1.0",
    description="Internal technology management platform for PayAssured IT assets, employees, and software subscriptions.",
    docs_url="/docs",
    redoc_url="/redoc",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origin_list,
    allow_credentials=False,
    allow_methods=["GET", "POST", "PATCH", "PUT", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept"],
)

_auth_limiter = SlidingWindowRateLimiter(max_requests=25, window_seconds=60)
_api_limiter = SlidingWindowRateLimiter(max_requests=180, window_seconds=60)
MAX_BODY_BYTES = 1_048_576  # 1 MB


@app.middleware("http")
async def security_and_rate_limit_middleware(request: Request, call_next) -> Response:  # type: ignore[no-untyped-def]
    content_length = request.headers.get("content-length")
    if content_length and content_length.isdigit() and int(content_length) > MAX_BODY_BYTES:
        return JSONResponse(
            status_code=status.HTTP_413_REQUEST_ENTITY_TOO_LARGE,
            content={"error": {"code": "PAYLOAD_TOO_LARGE", "message": "Request body exceeds 1 MB limit", "details": None}},
        )

    if settings.rate_limit_enabled:
        client_ip = request.client.host if request.client else "unknown"
        try:
            if request.url.path.startswith("/auth/login"):
                _auth_limiter.check(f"auth:{client_ip}")
            else:
                _api_limiter.check(f"api:{client_ip}")
        except HTTPException as exc:
            return JSONResponse(
                status_code=exc.status_code,
                content={"error": {"code": "RATE_LIMITED", "message": exc.detail, "details": None}},
            )

    response = await call_next(request)
    response.headers["X-Content-Type-Options"] = "nosniff"
    response.headers["X-Frame-Options"] = "DENY"
    response.headers["Referrer-Policy"] = "strict-origin-when-cross-origin"
    response.headers["Permissions-Policy"] = "geolocation=(), microphone=(), camera=()"
    return response


register_exception_handlers(app)

app.include_router(auth.router)
app.include_router(employees.router)
app.include_router(assets.router)
app.include_router(subscriptions.router)
app.include_router(dashboard.router)
app.include_router(budget.router)


@app.get("/health", tags=["System"])
def health_check() -> dict[str, str]:
    with engine.connect() as conn:
        conn.execute(text("SELECT 1"))
    return {"status": "ok", "database": "connected"}
