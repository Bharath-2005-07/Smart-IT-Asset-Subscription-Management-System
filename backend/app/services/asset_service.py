from sqlalchemy import asc, desc, func, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import BusinessRuleError, ConflictError, NotFoundError
from app.models.asset import Asset, AssetHistory
from app.models.employee import Employee
from app.schemas.asset import (
    AssetAssignRequest,
    AssetCreate,
    AssetHistoryItem,
    AssetResponse,
    AssetUnassignRequest,
    AssetUpdate,
)
from app.services.dates import is_within_next_30_days, today_ist
from app.services.finance import round_inr


def _to_asset_response(asset: Asset, include_history: bool = False) -> AssetResponse:
    ref_today = today_ist()
    expiring_soon = (
        asset.asset_status != "Retired"
        and is_within_next_30_days(asset.warranty_expiry_date, ref_today)
    )
    history_items: list[AssetHistoryItem] = []
    if include_history and asset.history:
        for h in asset.history:
            history_items.append(
                AssetHistoryItem(
                    id=h.id,
                    action=h.action,
                    previous_status=h.previous_status,
                    new_status=h.new_status,
                    employee_id=h.employee_id,
                    employee_name=h.employee.employee_name if h.employee else None,
                    remarks=h.remarks,
                    created_at=h.created_at,
                )
            )
    return AssetResponse(
        id=asset.id,
        asset_code=asset.asset_code,
        asset_name=asset.asset_name,
        asset_category=asset.asset_category,  # type: ignore[arg-type]
        brand=asset.brand,
        model=asset.model,
        serial_number=asset.serial_number,
        purchase_date=asset.purchase_date,
        purchase_price=round_inr(asset.purchase_price),
        warranty_expiry_date=asset.warranty_expiry_date,
        asset_status=asset.asset_status,  # type: ignore[arg-type]
        assigned_employee_id=asset.assigned_employee_id,
        assigned_employee=asset.assigned_employee,  # type: ignore[arg-type]
        notes=asset.notes,
        warranty_expiring_soon=expiring_soon,
        history=history_items,
        created_at=asset.created_at,
        updated_at=asset.updated_at,
    )


def list_assets(
    db: Session,
    category: str | None = None,
    status: str | None = None,
    assigned_employee_id: int | None = None,
    search: str | None = None,
    sort_by: str = "created_at",
    sort_order: str = "desc",
) -> list[AssetResponse]:
    stmt = select(Asset).options(selectinload(Asset.assigned_employee))
    if category:
        stmt = stmt.where(Asset.asset_category == category)
    if status:
        stmt = stmt.where(Asset.asset_status == status)
    if assigned_employee_id is not None:
        stmt = stmt.where(Asset.assigned_employee_id == assigned_employee_id)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            Asset.asset_name.ilike(pattern)
            | Asset.asset_code.ilike(pattern)
            | Asset.serial_number.ilike(pattern)
        )

    sort_columns = {
        "purchase_price": Asset.purchase_price,
        "purchase_date": Asset.purchase_date,
        "created_at": Asset.created_at,
        "asset_name": Asset.asset_name,
    }
    sort_col = sort_columns.get(sort_by, Asset.created_at)
    order_fn = asc if sort_order.lower() == "asc" else desc
    stmt = stmt.order_by(order_fn(sort_col), desc(Asset.id))

    assets = db.scalars(stmt).all()
    return [_to_asset_response(asset, include_history=False) for asset in assets]


def get_asset(db: Session, asset_pk: int) -> AssetResponse:
    stmt = (
        select(Asset)
        .options(
            selectinload(Asset.assigned_employee),
            selectinload(Asset.history).selectinload(AssetHistory.employee),
        )
        .where(Asset.id == asset_pk)
    )
    asset = db.scalar(stmt)
    if not asset:
        raise NotFoundError(f"Asset with ID {asset_pk} not found")
    return _to_asset_response(asset, include_history=True)


def create_asset(db: Session, payload: AssetCreate) -> AssetResponse:
    dup = db.scalar(
        select(Asset).where(func.lower(Asset.asset_code) == payload.asset_code.lower())
    )
    if dup:
        raise ConflictError(f"Asset ID '{payload.asset_code}' already exists")

    asset = Asset(
        asset_code=payload.asset_code,
        asset_name=payload.asset_name,
        asset_category=payload.asset_category,
        brand=payload.brand,
        model=payload.model,
        serial_number=payload.serial_number,
        purchase_date=payload.purchase_date,
        purchase_price=round_inr(payload.purchase_price),
        warranty_expiry_date=payload.warranty_expiry_date,
        asset_status="Available",
        assigned_employee_id=None,
        notes=payload.notes,
    )
    db.add(asset)
    db.flush()

    db.add(
        AssetHistory(
            asset_id=asset.id,
            employee_id=None,
            action="CREATED",
            previous_status=None,
            new_status="Available",
            remarks="Asset registered in inventory",
        )
    )
    db.commit()
    return get_asset(db, asset.id)


def update_asset(db: Session, asset_pk: int, payload: AssetUpdate) -> AssetResponse:
    asset = db.scalar(select(Asset).where(Asset.id == asset_pk))
    if not asset:
        raise NotFoundError(f"Asset with ID {asset_pk} not found")

    if payload.asset_code is not None and payload.asset_code.lower() != asset.asset_code.lower():
        dup = db.scalar(
            select(Asset).where(
                func.lower(Asset.asset_code) == payload.asset_code.lower(),
                Asset.id != asset_pk,
            )
        )
        if dup:
            raise ConflictError(f"Asset ID '{payload.asset_code}' already exists")
        asset.asset_code = payload.asset_code

    effective_purchase_date = payload.purchase_date or asset.purchase_date
    effective_warranty = (
        payload.warranty_expiry_date
        if "warranty_expiry_date" in payload.model_fields_set
        else asset.warranty_expiry_date
    )
    if effective_warranty is not None and effective_warranty < effective_purchase_date:
        raise BusinessRuleError("Warranty expiry date cannot be earlier than purchase date")

    previous_status = asset.asset_status

    if payload.asset_status is not None and payload.asset_status != asset.asset_status:
        if payload.asset_status == "Assigned" and asset.assigned_employee_id is None:
            raise BusinessRuleError(
                "Cannot manually set status to Assigned without assigning an employee. "
                "Use the assign endpoint instead."
            )
        if asset.assigned_employee_id is not None and payload.asset_status != "Assigned":
            raise ConflictError(
                "Cannot change status while asset is assigned to an employee. "
                "Unassign the asset first."
            )
        asset.asset_status = payload.asset_status

    if payload.asset_name is not None:
        asset.asset_name = payload.asset_name
    if payload.asset_category is not None:
        asset.asset_category = payload.asset_category
    if payload.brand is not None:
        asset.brand = payload.brand
    if payload.model is not None:
        asset.model = payload.model
    if payload.serial_number is not None:
        asset.serial_number = payload.serial_number
    if payload.purchase_date is not None:
        asset.purchase_date = payload.purchase_date
    if payload.purchase_price is not None:
        asset.purchase_price = round_inr(payload.purchase_price)
    if "warranty_expiry_date" in payload.model_fields_set:
        asset.warranty_expiry_date = payload.warranty_expiry_date
    if "notes" in payload.model_fields_set:
        asset.notes = payload.notes

    action = "STATUS_CHANGED" if previous_status != asset.asset_status else "UPDATED"
    db.add(
        AssetHistory(
            asset_id=asset.id,
            employee_id=asset.assigned_employee_id,
            action=action,
            previous_status=previous_status,
            new_status=asset.asset_status,
            remarks="Asset details updated",
        )
    )
    db.commit()
    return get_asset(db, asset.id)


def assign_asset(db: Session, asset_pk: int, payload: AssetAssignRequest) -> AssetResponse:
    asset = db.scalar(select(Asset).where(Asset.id == asset_pk).with_for_update())
    if not asset:
        raise NotFoundError(f"Asset with ID {asset_pk} not found")

    if asset.asset_status == "Assigned" or asset.assigned_employee_id is not None:
        raise ConflictError("Asset is already assigned to an employee. Unassign it first.")
    if asset.asset_status in ("Under Maintenance", "Retired"):
        raise ConflictError(
            f"Assets with status '{asset.asset_status}' cannot be assigned."
        )

    employee = db.scalar(select(Employee).where(Employee.id == payload.employee_id))
    if not employee:
        raise NotFoundError(f"Employee with ID {payload.employee_id} not found")
    if employee.employment_status != "Active":
        raise ConflictError(
            f"Employee '{employee.employee_name}' is Inactive and cannot receive IT assets."
        )

    previous_status = asset.asset_status
    asset.assigned_employee_id = employee.id
    asset.asset_status = "Assigned"

    db.add(
        AssetHistory(
            asset_id=asset.id,
            employee_id=employee.id,
            action="ASSIGNED",
            previous_status=previous_status,
            new_status="Assigned",
            remarks=payload.remarks or f"Assigned to {employee.employee_name}",
        )
    )
    db.commit()
    return get_asset(db, asset.id)


def unassign_asset(db: Session, asset_pk: int, payload: AssetUnassignRequest | None = None) -> AssetResponse:
    asset = db.scalar(select(Asset).where(Asset.id == asset_pk).with_for_update())
    if not asset:
        raise NotFoundError(f"Asset with ID {asset_pk} not found")

    if asset.asset_status != "Assigned" or asset.assigned_employee_id is None:
        raise ConflictError("Asset is not currently assigned to any employee.")

    previous_employee_id = asset.assigned_employee_id
    asset.assigned_employee_id = None
    asset.asset_status = "Available"

    db.add(
        AssetHistory(
            asset_id=asset.id,
            employee_id=previous_employee_id,
            action="UNASSIGNED",
            previous_status="Assigned",
            new_status="Available",
            remarks=(payload.remarks if payload and payload.remarks else "Asset unassigned and returned to inventory"),
        )
    )
    db.commit()
    return get_asset(db, asset.id)
