from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.core.security import get_current_user, require_roles
from app.models.user import User
from app.schemas.common import EmploymentStatus
from app.schemas.employee import EmployeeCreate, EmployeeResponse, EmployeeUpdate
from app.services import employee_service

router = APIRouter(prefix="/employees", tags=["Employees"])


@router.post("", response_model=EmployeeResponse, status_code=status.HTTP_201_CREATED)
def create_employee(
    payload: EmployeeCreate,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> EmployeeResponse:
    return employee_service.create_employee(db, payload)


@router.get("", response_model=list[EmployeeResponse])
def list_employees(
    department: str | None = Query(default=None, max_length=100),
    employment_status: EmploymentStatus | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> list[EmployeeResponse]:
    return employee_service.list_employees(
        db,
        department=department,
        employment_status=employment_status,
        search=search,
    )


@router.get("/{employee_id}", response_model=EmployeeResponse)
def get_employee(
    employee_id: int,
    _: User = Depends(get_current_user),
    db: Session = Depends(get_db),
) -> EmployeeResponse:
    return employee_service.get_employee(db, employee_id)


@router.patch("/{employee_id}", response_model=EmployeeResponse)
def update_employee(
    employee_id: int,
    payload: EmployeeUpdate,
    _: User = Depends(require_roles("Admin", "IT Manager")),
    db: Session = Depends(get_db),
) -> EmployeeResponse:
    return employee_service.update_employee(db, employee_id, payload)
