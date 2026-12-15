from typing import Literal

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.user import User
from app.schemas.asset import (
    AssetAssignRequest,
    AssetCreate,
    AssetResponse,
    AssetUnassignRequest,
    AssetUpdate,
)
from app.schemas.common import AssetCategory, AssetStatus
from app.services import asset_service

router = APIRouter(prefix="/assets", tags=["IT Assets"])


@router.post("", response_model=AssetResponse, status_code=status.HTTP_201_CREATED)
def create_asset(
    payload: AssetCreate,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> AssetResponse:
    return asset_service.create_asset(db, payload)


@router.get("", response_model=list[AssetResponse])
def list_assets(
    category: AssetCategory | None = Query(default=None),
    status_filter: AssetStatus | None = Query(default=None, alias="status"),
    assigned_employee_id: int | None = Query(default=None, gt=0),
    search: str | None = Query(default=None, max_length=120),
    sort_by: Literal["purchase_price", "purchase_date", "created_at", "asset_name"] = Query(
        default="created_at"
    ),
    sort_order: Literal["asc", "desc"] = Query(default="desc"),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[AssetResponse]:
    return asset_service.list_assets(
        db,
        category=category,
        status=status_filter,
        assigned_employee_id=assigned_employee_id,
        search=search,
        sort_by=sort_by,
        sort_order=sort_order,
    )


@router.get("/{asset_id}", response_model=AssetResponse)
def get_asset(
    asset_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> AssetResponse:
    return asset_service.get_asset(db, asset_id)


@router.patch("/{asset_id}", response_model=AssetResponse)
def update_asset(
    asset_id: int,
    payload: AssetUpdate,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> AssetResponse:
    return asset_service.update_asset(db, asset_id, payload)


@router.post("/{asset_id}/assign", response_model=AssetResponse)
def assign_asset(
    asset_id: int,
    payload: AssetAssignRequest,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> AssetResponse:
    return asset_service.assign_asset(db, asset_id, payload)


@router.post("/{asset_id}/unassign", response_model=AssetResponse)
def unassign_asset(
    asset_id: int,
    payload: AssetUnassignRequest | None = None,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> AssetResponse:
    return asset_service.unassign_asset(db, asset_id, payload)
