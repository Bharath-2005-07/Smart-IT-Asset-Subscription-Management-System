from functools import lru_cache

from pydantic_settings import BaseSettings, SettingsConfigDict
from sqlalchemy.engine import URL


class Settings(BaseSettings):
    """Application settings loaded from environment variables."""

    app_name: str = "PayAssured IT Asset & Subscription Management API"
    app_env: str = "development"

    db_host: str = "localhost"
    db_port: int = 3306
    db_user: str = "root"
    db_password: str = ""
    db_name: str = "payassured_it_assets"
    database_url: str = ""

    cors_origins: str = "http://localhost:5173,http://127.0.0.1:5173"

    # Security & JWT
    jwt_secret_key: str = "payassured-dev-secret-change-in-production-2026"
    jwt_algorithm: str = "HS256"
    jwt_expire_minutes: int = 480
    rate_limit_enabled: bool = True

    # Optional SMTP for Renewal Reminders
    smtp_host: str = ""
    smtp_port: int = 587
    smtp_user: str = ""
    smtp_password: str = ""
    smtp_from_email: str = "noreply@payassured.local"

    model_config = SettingsConfigDict(
        env_file=(".env", "../.env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def effective_database_url(self) -> str | URL:
        """Build a safe SQLAlchemy URL (handles special characters in DB_PASSWORD)."""
        if self.database_url.startswith("sqlite"):
            return self.database_url
        if self.db_password and self.db_password != "your_mysql_password":
            return URL.create(
                drivername="mysql+pymysql",
                username=self.db_user,
                password=self.db_password,
                host=self.db_host,
                port=self.db_port,
                database=self.db_name,
            )
        if self.database_url:
            return self.database_url
        return URL.create(
            drivername="mysql+pymysql",
            username=self.db_user,
            password=self.db_password,
            host=self.db_host,
            port=self.db_port,
            database=self.db_name,
        )

    @property
    def cors_origin_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
