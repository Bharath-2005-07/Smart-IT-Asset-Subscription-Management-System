from datetime import date, datetime
from decimal import Decimal

from sqlalchemy import (
    Boolean,
    Date,
    DateTime,
    Enum,
    ForeignKey,
    Integer,
    Numeric,
    String,
    Text,
    func,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base


class Subscription(Base):
    __tablename__ = "subscriptions"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    subscription_name: Mapped[str] = mapped_column(String(150), nullable=False)
    service_provider: Mapped[str] = mapped_column(String(150), nullable=False)
    subscription_category: Mapped[str] = mapped_column(
        Enum(
            "Productivity Software",
            "Cloud Infrastructure",
            "Artificial Intelligence",
            "Developer Tools",
            "Security",
            "Domain and Hosting",
            "Communication",
            "Other",
            name="subscription_category_enum",
        ),
        nullable=False,
        index=True,
    )
    subscription_cost: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    billing_cycle: Mapped[str] = mapped_column(
        Enum("Monthly", "Quarterly", "Half-Yearly", "Yearly", name="billing_cycle_enum"),
        nullable=False,
        index=True,
    )
    subscription_start_date: Mapped[date] = mapped_column(Date, nullable=False)
    next_renewal_date: Mapped[date] = mapped_column(Date, nullable=False, index=True)
    total_licenses: Mapped[int] = mapped_column(Integer, nullable=False)
    used_licenses: Mapped[int] = mapped_column(Integer, nullable=False, default=0)
    subscription_status: Mapped[str] = mapped_column(
        Enum("Active", "Expired", "Cancelled", name="subscription_status_enum"),
        nullable=False,
        default="Active",
        index=True,
    )
    auto_renewal: Mapped[bool] = mapped_column(Boolean, nullable=False, default=True)
    notes: Mapped[str | None] = mapped_column(Text, nullable=True)
    created_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now(), onupdate=func.now()
    )

    renewals: Mapped[list["SubscriptionRenewal"]] = relationship(
        "SubscriptionRenewal",
        back_populates="subscription",
        cascade="all, delete-orphan",
        order_by="SubscriptionRenewal.renewed_at.desc()",
    )


class SubscriptionRenewal(Base):
    __tablename__ = "subscription_renewals"

    id: Mapped[int] = mapped_column(primary_key=True, autoincrement=True)
    subscription_id: Mapped[int] = mapped_column(
        ForeignKey("subscriptions.id", ondelete="CASCADE"), nullable=False, index=True
    )
    previous_renewal_date: Mapped[date] = mapped_column(Date, nullable=False)
    new_renewal_date: Mapped[date] = mapped_column(Date, nullable=False)
    billing_cycle: Mapped[str] = mapped_column(
        Enum("Monthly", "Quarterly", "Half-Yearly", "Yearly", name="renewal_cycle_enum"),
        nullable=False,
    )
    cost_at_renewal: Mapped[Decimal] = mapped_column(Numeric(12, 2), nullable=False)
    renewed_at: Mapped[datetime] = mapped_column(
        DateTime, nullable=False, server_default=func.now()
    )

    subscription: Mapped["Subscription"] = relationship(
        "Subscription", back_populates="renewals"
    )
