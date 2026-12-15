from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import Date, DateTime, Enum, ForeignKey, Numeric, String, Text, func
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Asset(Base):
    __tablename__ = "assets"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    asset_code: Mapped[str] = mapped_column(String(50), unique=True, nullable=False)
    asset_name: Mapped[str] = mapped_column(String(150), nullable=False)
    asset_category: Mapped[str] = mapped_column(
        Enum(
            "Laptop",
            "Desktop",
            "Mobile Phone",
            "Monitor",
            "Networking Equipment",
            "Accessories",
            "Other",
            name="asset_category_enum",
        ),
        nullable=False,
        index=True,
    )
    brand: Mapped[str] = mapped_column(String(100), nullable=False)
    model: Mapped[str] = mapped_column(String(100), nullable=False)
    serial_number: Mapped[str] = mapped_column(String(120), nullable=False)
    purchase_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    purchase_price: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    warranty_expiry_date: Mapped[date | None] = mapped_column(
        Date, nullable=True, index=True
    )
    asset_status: Mapped[str] = mapped_column(
        Enum(
            "Available",
            "Assigned",
            "Under Maintenance",
            "Retired",
            name="asset_status_enum",
        ),
        nullable=False,
        default="Available",
        index=True,
    )
    assigned_employee_id: Mapped[int | None] = mapped_column(
        ForeignKey("employees.id", ondelete="RESTRICT", onupdate="CASCADE"),
        nullable=True,
        index=True,
    )
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    assigned_employee: Mapped["Employee | None"] = relationship(  # type: ignore[name-defined]  # noqa: F821
        "Employee", back_populates="assigned_assets"
    )
    history: Mapped[list["AssetHistory"]] = relationship(
        "AssetHistory",
        back_populates="asset",
        cascade="all, delete-orphan",
        order_by="AssetHistory.created_at.desc()",
    )


class AssetHistory(Base):
    __tablename__ = "asset_history"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    asset_id: Mapped[int] = mapped_column(
        ForeignKey("assets.id", ondelete="CASCADE"), nullable=False, index=True
    )
    employee_id: Mapped[int | None] = mapped_column(
        ForeignKey("employees.id", ondelete="SET NULL"), nullable=True
    )
    action: Mapped[str] = mapped_column(
        Enum(
            "CREATED",
            "ASSIGNED",
            "UNASSIGNED",
            "STATUS_CHANGED",
            "UPDATED",
            name="asset_history_action_enum",
        ),
        nullable=False,
    )
    previous_status: Mapped[str | None] = mapped_column(String(50), nullable=True)
    new_status: Mapped[str | None] = mapped_column(String(50), nullable=True)
    remarks: Mapped[str | None] = mapped_column(String(255), nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )

    asset: Mapped["Asset"] = relationship("Asset", back_populates="history")
    employee: Mapped["Employee | None"] = relationship("Employee")  # type: ignore[name-defined]  # noqa: F821
