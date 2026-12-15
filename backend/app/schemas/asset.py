from datetime import date, datetime
from decimal import Decimal

from pydantic import BaseModel, ConfigDict, Field, field_validator, model_validator

from app.schemas.common import AssetCategory, AssetStatus
from app.services.dates import today_ist


class AssetCreate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    asset_code: str = Field(..., min_length=2, max_length=50)
    asset_name: str = Field(..., min_length=2, max_length=150)
    asset_category: AssetCategory
    brand: str = Field(..., min_length=1, max_length=100)
    model: str = Field(..., min_length=1, max_length=100)
    serial_number: str = Field(..., min_length=2, max_length=120)
    purchase_date: date
    purchase_price: Decimal = Field(..., gt=Decimal("0"))
    warranty_expiry_date: date | None = None
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("asset_code", "asset_name", "brand", "model", "serial_number")
    @classmethod
    def strip_required(cls, v: str) -> str:
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned

    @field_validator("purchase_date")
    @classmethod
    def validate_purchase_date_not_future(cls, v: date | None) -> date | None:
        if v is not None and v > today_ist():
            raise ValueError("Purchase date cannot be in the future")
        return v

    @model_validator(mode="after")
    def validate_dates(self) -> "AssetCreate":
        if self.purchase_date > today_ist():
            raise ValueError("Purchase date cannot be in the future")
        if self.warranty_expiry_date is not None and self.warranty_expiry_date < self.purchase_date:
            raise ValueError("Warranty expiry date cannot be earlier than purchase date")
        return self


class AssetUpdate(BaseModel):
    model_config = ConfigDict(extra="forbid")

    asset_code: str | None = Field(default=None, min_length=2, max_length=50)
    asset_name: str | None = Field(default=None, min_length=2, max_length=150)
    asset_category: AssetCategory | None = None
    brand: str | None = Field(default=None, min_length=1, max_length=100)
    model: str | None = Field(default=None, min_length=1, max_length=100)
    serial_number: str | None = Field(default=None, min_length=2, max_length=120)
    purchase_date: date | None = None
    purchase_price: Decimal | None = Field(default=None, gt=Decimal("0"))
    warranty_expiry_date: date | None = None
    asset_status: AssetStatus | None = None
    notes: str | None = Field(default=None, max_length=2000)

    @field_validator("asset_code", "asset_name", "brand", "model", "serial_number")
    @classmethod
    def strip_optional(cls, v: str | None) -> str | None:
        if v is None:
            return None
        cleaned = v.strip()
        if not cleaned:
            raise ValueError("Field cannot be blank")
        return cleaned

    @field_validator("purchase_date")
    @classmethod
    def validate_purchase_date_not_future(cls, v: date | None) -> date | None:
        if v is not None and v > today_ist():
            raise ValueError("Purchase date cannot be in the future")
        return v


class AssetAssignRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    employee_id: int = Field(..., gt=0, description="Primary key ID of the active employee")
    remarks: str | None = Field(default=None, max_length=255)


class AssetUnassignRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    remarks: str | None = Field(default=None, max_length=255)


class EmployeeBrief(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    employee_id: str
    employee_name: str
    email: str
    department: str
    employment_status: str


class AssetHistoryItem(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    action: str
    previous_status: str | None
    new_status: str | None
    employee_id: int | None
    employee_name: str | None = None
    remarks: str | None
    created_at: datetime


class AssetResponse(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: int
    asset_code: str
    asset_name: str
    asset_category: AssetCategory
    brand: str
    model: str
    serial_number: str
    purchase_date: date
    purchase_price: Decimal
    warranty_expiry_date: date | None
    asset_status: AssetStatus
    assigned_employee_id: int | None
    assigned_employee: EmployeeBrief | None = None
    notes: str | None
    warranty_expiring_soon: bool = False
    history: list[AssetHistoryItem] = []
    created_at: datetime
    updated_at: datetime
