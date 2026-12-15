import os
from collections.abc import Generator
from decimal import Decimal

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import StaticPool

os.environ["DATABASE_URL"] = "sqlite:///:memory:"
os.environ["RATE_LIMIT_ENABLED"] = "false"

from app.core.database import Base, get_db  # noqa: E402
from app.core.security import create_access_token, hash_password  # noqa: E402
from app.main import app  # noqa: E402
from app.models.operations import TechnologyBudget  # noqa: E402
from app.models.user import User  # noqa: E402

TEST_ENGINE = create_engine(
    "sqlite:///:memory:",
    connect_args={"check_same_thread": False},
    poolclass=StaticPool,
)
TestingSessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=TEST_ENGINE)


@pytest.fixture()
def db_session() -> Generator[Session, None, None]:
    Base.metadata.create_all(bind=TEST_ENGINE)
    session = TestingSessionLocal()
    try:
        admin = User(
            email="admin@payassured.local",
            full_name="Test Admin",
            password_hash=hash_password("Admin@123"),
            role="Admin",
            is_active=True,
        )
        manager = User(
            email="manager@payassured.local",
            full_name="Test Manager",
            password_hash=hash_password("Manager@123"),
            role="IT Manager",
            is_active=True,
        )
        viewer = User(
            email="viewer@payassured.local",
            full_name="Test Viewer",
            password_hash=hash_password("Viewer@123"),
            role="Viewer",
            is_active=True,
        )
        budget = TechnologyBudget(
            monthly_budget_inr=Decimal("100000.00"),
            alert_threshold_pct=85,
            updated_by="admin@payassured.local",
        )
        session.add_all([admin, manager, viewer, budget])
        session.commit()
        yield session
    finally:
        session.close()
        Base.metadata.drop_all(bind=TEST_ENGINE)


@pytest.fixture()
def client(db_session: Session) -> Generator[TestClient, None, None]:
    def _override_get_db() -> Generator[Session, None, None]:
        yield db_session

    app.dependency_overrides[get_db] = _override_get_db
    with TestClient(app) as c:
        yield c
    app.dependency_overrides.clear()


@pytest.fixture()
def admin_headers(db_session: Session) -> dict[str, str]:
    user = db_session.query(User).filter_by(role="Admin").one()
    return {"Authorization": f"Bearer {create_access_token(user)}"}


@pytest.fixture()
def manager_headers(db_session: Session) -> dict[str, str]:
    user = db_session.query(User).filter_by(role="IT Manager").one()
    return {"Authorization": f"Bearer {create_access_token(user)}"}


@pytest.fixture()
def viewer_headers(db_session: Session) -> dict[str, str]:
    user = db_session.query(User).filter_by(role="Viewer").one()
    return {"Authorization": f"Bearer {create_access_token(user)}"}
