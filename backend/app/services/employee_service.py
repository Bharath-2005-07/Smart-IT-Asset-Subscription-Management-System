from sqlalchemy import func, select
from sqlalchemy.orm import Session, selectinload

from app.core.exceptions import ConflictError, NotFoundError
from app.models.employee import Employee
from app.schemas.employee import EmployeeCreate, EmployeeResponse, EmployeeUpdate


def _to_employee_response(emp: Employee) -> EmployeeResponse:
    assets = emp.assigned_assets or []
    return EmployeeResponse(
        id=emp.id,
        employee_id=emp.employee_id,
        employee_name=emp.employee_name,
        email=emp.email,
        department=emp.department,
        employment_status=emp.employment_status,  # type: ignore[arg-type]
        assigned_assets_count=len(assets),
        assigned_assets=assets,  # type: ignore[arg-type]
        created_at=emp.created_at,
        updated_at=emp.updated_at,
    )


def list_employees(
    db: Session,
    department: str | None = None,
    employment_status: str | None = None,
    search: str | None = None,
) -> list[EmployeeResponse]:
    stmt = select(Employee).options(selectinload(Employee.assigned_assets))
    if department:
        stmt = stmt.where(Employee.department == department.strip())
    if employment_status:
        stmt = stmt.where(Employee.employment_status == employment_status)
    if search:
        pattern = f"%{search.strip()}%"
        stmt = stmt.where(
            Employee.employee_name.ilike(pattern)
            | Employee.employee_id.ilike(pattern)
            | Employee.email.ilike(pattern)
        )
    stmt = stmt.order_by(Employee.employee_name.asc())
    employees = db.scalars(stmt).all()
    return [_to_employee_response(emp) for emp in employees]


def get_employee(db: Session, employee_pk: int) -> EmployeeResponse:
    stmt = (
        select(Employee)
        .options(selectinload(Employee.assigned_assets))
        .where(Employee.id == employee_pk)
    )
    emp = db.scalar(stmt)
    if not emp:
        raise NotFoundError(f"Employee with ID {employee_pk} not found")
    return _to_employee_response(emp)


def create_employee(db: Session, payload: EmployeeCreate) -> EmployeeResponse:
    existing_emp_id = db.scalar(
        select(Employee).where(func.lower(Employee.employee_id) == payload.employee_id.lower())
    )
    if existing_emp_id:
        raise ConflictError(f"Employee ID '{payload.employee_id}' already exists")

    existing_email = db.scalar(
        select(Employee).where(func.lower(Employee.email) == payload.email.lower())
    )
    if existing_email:
        raise ConflictError(f"Email '{payload.email}' is already registered")

    emp = Employee(
        employee_id=payload.employee_id,
        employee_name=payload.employee_name,
        email=payload.email,
        department=payload.department,
        employment_status=payload.employment_status,
    )
    db.add(emp)
    db.commit()
    db.refresh(emp)
    return get_employee(db, emp.id)


def update_employee(db: Session, employee_pk: int, payload: EmployeeUpdate) -> EmployeeResponse:
    emp = db.scalar(
        select(Employee)
        .options(selectinload(Employee.assigned_assets))
        .where(Employee.id == employee_pk)
    )
    if not emp:
        raise NotFoundError(f"Employee with ID {employee_pk} not found")

    if payload.employee_id is not None and payload.employee_id.lower() != emp.employee_id.lower():
        dup = db.scalar(
            select(Employee).where(
                func.lower(Employee.employee_id) == payload.employee_id.lower(),
                Employee.id != employee_pk,
            )
        )
        if dup:
            raise ConflictError(f"Employee ID '{payload.employee_id}' already exists")
        emp.employee_id = payload.employee_id

    if payload.email is not None and payload.email.lower() != emp.email.lower():
        dup = db.scalar(
            select(Employee).where(
                func.lower(Employee.email) == payload.email.lower(),
                Employee.id != employee_pk,
            )
        )
        if dup:
            raise ConflictError(f"Email '{payload.email}' is already registered")
        emp.email = payload.email

    if payload.employee_name is not None:
        emp.employee_name = payload.employee_name
    if payload.department is not None:
        emp.department = payload.department
    if payload.employment_status is not None:
        if payload.employment_status == "Inactive" and len(emp.assigned_assets) > 0:
            raise ConflictError(
                "Cannot mark employee as Inactive while they still have assigned IT assets. "
                "Please unassign their assets first."
            )
        emp.employment_status = payload.employment_status

    db.commit()
    return get_employee(db, employee_pk)
