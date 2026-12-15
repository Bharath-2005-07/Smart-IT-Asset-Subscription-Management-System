from datetime import timedelta

from fastapi.testclient import TestClient

from app.services.dates import today_ist


def test_auth_login_and_rbac_enforcement(
    client: TestClient,
    admin_headers: dict[str, str],
    manager_headers: dict[str, str],
    viewer_headers: dict[str, str],
) -> None:
    # Unauthenticated request blocked
    assert client.get("/employees").status_code == 401
    assert client.get("/auth/me", headers={"Authorization": "Bearer invalid.jwt.token"}).status_code == 401

    # Invalid login blocked
    bad_login = client.post(
        "/auth/login", json={"email": "admin@payassured.local", "password": "wrong"}
    )
    assert bad_login.status_code == 401

    # Valid login returns token and /auth/me resolves profile
    good_login = client.post(
        "/auth/login", json={"email": "admin@payassured.local", "password": "Admin@123"}
    )
    assert good_login.status_code == 200
    assert good_login.json()["user"]["role"] == "Admin"
    me = client.get("/auth/me", headers=admin_headers)
    assert me.status_code == 200
    assert me.json()["email"] == "admin@payassured.local"

    # Viewer can read, cannot write
    assert client.get("/employees", headers=viewer_headers).status_code == 200
    emp_payload = {
        "employee_id": "EMP-901",
        "employee_name": "Viewer Blocked",
        "email": "blocked@example.com",
        "department": "Engineering",
        "employment_status": "Active",
    }
    assert client.post("/employees", json=emp_payload, headers=viewer_headers).status_code == 403

    # IT Manager can create employee, cannot update Admin-only budget
    assert client.post("/employees", json=emp_payload, headers=manager_headers).status_code == 201
    assert (
        client.put(
            "/budget",
            json={"monthly_budget_inr": 200000, "alert_threshold_pct": 80},
            headers=manager_headers,
        ).status_code
        == 403
    )
    assert (
        client.put(
            "/budget",
            json={"monthly_budget_inr": 200000, "alert_threshold_pct": 80},
            headers=admin_headers,
        ).status_code
        == 200
    )
    budget = client.get("/budget", headers=viewer_headers)
    assert budget.status_code == 200
    assert budget.json()["monthly_budget_inr"] == "200000.00"


def test_employee_filters_updates_and_not_found(
    client: TestClient,
    manager_headers: dict[str, str],
) -> None:
    e1 = client.post(
        "/employees",
        json={
            "employee_id": "EMP-201",
            "employee_name": "Neha Kapoor",
            "email": "neha@example.com",
            "department": "Finance",
            "employment_status": "Active",
        },
        headers=manager_headers,
    )
    e2 = client.post(
        "/employees",
        json={
            "employee_id": "EMP-202",
            "employee_name": "Kabir Mehta",
            "email": "kabir@example.com",
            "department": "Engineering",
            "employment_status": "Inactive",
        },
        headers=manager_headers,
    )
    assert e1.status_code == 201 and e2.status_code == 201
    e1_id = e1.json()["id"]

    # Filters & search
    assert len(client.get("/employees?department=Finance", headers=manager_headers).json()) == 1
    assert (
        len(client.get("/employees?employment_status=Inactive", headers=manager_headers).json())
        == 1
    )
    assert len(client.get("/employees?search=neha", headers=manager_headers).json()) == 1

    # Get & Patch
    assert client.get(f"/employees/{e1_id}", headers=manager_headers).status_code == 200
    assert client.get("/employees/99999", headers=manager_headers).status_code == 404

    upd = client.patch(
        f"/employees/{e1_id}",
        json={"department": "Product", "employee_name": "Neha K."},
        headers=manager_headers,
    )
    assert upd.status_code == 200
    assert upd.json()["department"] == "Product"

    # Duplicate email on PATCH -> 409
    dup_patch = client.patch(
        f"/employees/{e1_id}",
        json={"email": "kabir@example.com"},
        headers=manager_headers,
    )
    assert dup_patch.status_code == 409


def test_employee_and_asset_lifecycle_filters_and_edge_cases(
    client: TestClient,
    manager_headers: dict[str, str],
) -> None:
    res_active = client.post(
        "/employees",
        json={
            "employee_id": "EMP-101",
            "employee_name": "Aarav Test",
            "email": "Aarav.Test@Example.com",
            "department": "Engineering",
            "employment_status": "Active",
        },
        headers=manager_headers,
    )
    assert res_active.status_code == 201
    active_emp_id = res_active.json()["id"]
    assert res_active.json()["email"] == "aarav.test@example.com"

    # Duplicate email returns 409
    dup_emp = client.post(
        "/employees",
        json={
            "employee_id": "EMP-102",
            "employee_name": "Dup",
            "email": "aarav.test@example.com",
            "department": "Engineering",
            "employment_status": "Active",
        },
        headers=manager_headers,
    )
    assert dup_emp.status_code == 409

    res_inactive = client.post(
        "/employees",
        json={
            "employee_id": "EMP-103",
            "employee_name": "Inactive Emp",
            "email": "inactive@example.com",
            "department": "HR",
            "employment_status": "Inactive",
        },
        headers=manager_headers,
    )
    inactive_emp_id = res_inactive.json()["id"]

    # Create asset (invalid warranty < purchase_date rejected)
    bad_asset = client.post(
        "/assets",
        json={
            "asset_code": "AST-900",
            "asset_name": "Bad Warranty Laptop",
            "asset_category": "Laptop",
            "brand": "Apple",
            "model": "M3",
            "serial_number": "SN-900",
            "purchase_date": "2026-06-01",
            "purchase_price": 100000,
            "warranty_expiry_date": "2026-05-01",
        },
        headers=manager_headers,
    )
    assert bad_asset.status_code == 422

    # Create two valid assets
    res_asset = client.post(
        "/assets",
        json={
            "asset_code": "AST-101",
            "asset_name": "MacBook Pro 14",
            "asset_category": "Laptop",
            "brand": "Apple",
            "model": "M3",
            "serial_number": "SN-101",
            "purchase_date": "2026-06-01",
            "purchase_price": 150000,
            "warranty_expiry_date": (today_ist() + timedelta(days=15)).isoformat(),
        },
        headers=manager_headers,
    )
    assert res_asset.status_code == 201
    asset_id = res_asset.json()["id"]
    assert res_asset.json()["asset_status"] == "Available"

    client.post(
        "/assets",
        json={
            "asset_code": "AST-102",
            "asset_name": "Dell Monitor 27",
            "asset_category": "Monitor",
            "brand": "Dell",
            "model": "U2723QE",
            "serial_number": "SN-102",
            "purchase_date": "2026-07-01",
            "purchase_price": 50000,
        },
        headers=manager_headers,
    )

    # Filtering, searching, sorting
    assert (
        len(client.get("/assets?category=Laptop&status=Available", headers=manager_headers).json())
        == 1
    )
    assert len(client.get("/assets?search=SN-102", headers=manager_headers).json()) == 1
    sorted_assets = client.get(
        "/assets?sort_by=purchase_price&sort_order=asc", headers=manager_headers
    ).json()
    assert sorted_assets[0]["asset_code"] == "AST-102"

    # Partial PATCH cross-validation (warranty < existing purchase_date -> 400)
    bad_patch = client.patch(
        f"/assets/{asset_id}",
        json={"warranty_expiry_date": "2026-01-01"},
        headers=manager_headers,
    )
    assert bad_patch.status_code == 400
    assert client.get("/assets/99999", headers=manager_headers).status_code == 404

    # Cannot assign to Inactive employee
    assert (
        client.post(
            f"/assets/{asset_id}/assign",
            json={"employee_id": inactive_emp_id},
            headers=manager_headers,
        ).status_code
        == 409
    )

    # Assign to Active employee
    assigned = client.post(
        f"/assets/{asset_id}/assign",
        json={"employee_id": active_emp_id},
        headers=manager_headers,
    )
    assert assigned.status_code == 200
    assert assigned.json()["asset_status"] == "Assigned"
    assert (
        len(
            client.get(
                f"/assets?assigned_employee_id={active_emp_id}", headers=manager_headers
            ).json()
        )
        == 1
    )

    # Cannot mark employee Inactive while holding asset
    assert (
        client.patch(
            f"/employees/{active_emp_id}",
            json={"employment_status": "Inactive"},
            headers=manager_headers,
        ).status_code
        == 409
    )

    # Cannot assign already assigned asset
    assert (
        client.post(
            f"/assets/{asset_id}/assign",
            json={"employee_id": active_emp_id},
            headers=manager_headers,
        ).status_code
        == 409
    )

    # Unassign returns status to Available
    unassigned = client.post(f"/assets/{asset_id}/unassign", headers=manager_headers)
    assert unassigned.status_code == 200
    assert unassigned.json()["asset_status"] == "Available"

    # Set Under Maintenance -> cannot assign
    client.patch(
        f"/assets/{asset_id}", json={"asset_status": "Under Maintenance"}, headers=manager_headers
    )
    assert (
        client.post(
            f"/assets/{asset_id}/assign",
            json={"employee_id": active_emp_id},
            headers=manager_headers,
        ).status_code
        == 409
    )


def test_subscriptions_renewals_and_dashboard_calculations(
    client: TestClient,
    manager_headers: dict[str, str],
) -> None:
    today = today_ist()
    # Active subscription (Quarterly ₹30,000 -> ₹10,000/mo, ₹1,20,000/yr, 4/10 licenses -> 40% underutilized)
    sub_active = client.post(
        "/subscriptions",
        json={
            "subscription_name": "Cloud Hosting",
            "service_provider": "AWS",
            "subscription_category": "Cloud Infrastructure",
            "subscription_cost": 30000,
            "billing_cycle": "Quarterly",
            "subscription_start_date": (today - timedelta(days=60)).isoformat(),
            "next_renewal_date": (today + timedelta(days=10)).isoformat(),
            "total_licenses": 10,
            "used_licenses": 4,
            "subscription_status": "Active",
            "auto_renewal": True,
        },
        headers=manager_headers,
    )
    assert sub_active.status_code == 201
    sub_id = sub_active.json()["id"]
    assert sub_active.json()["is_underutilized"] is True
    assert sub_active.json()["monthly_equivalent_cost"] == "10000.00"

    # Cancelled subscription must be excluded from dashboard totals & cannot be renewed
    sub_cancelled = client.post(
        "/subscriptions",
        json={
            "subscription_name": "Legacy Tool",
            "service_provider": "OldCo",
            "subscription_category": "Other",
            "subscription_cost": 50000,
            "billing_cycle": "Monthly",
            "subscription_start_date": "2026-01-01",
            "next_renewal_date": "2026-02-01",
            "total_licenses": 10,
            "used_licenses": 2,
            "subscription_status": "Cancelled",
            "auto_renewal": False,
        },
        headers=manager_headers,
    )
    assert sub_cancelled.status_code == 201
    assert (
        client.post(f"/subscriptions/{sub_cancelled.json()['id']}/renew", headers=manager_headers)
        .status_code
        == 409
    )

    # List filters, GET detail, & PATCH partial cross-validation
    filtered = client.get(
        "/subscriptions?status=Active&billing_cycle=Quarterly&search=Cloud",
        headers=manager_headers,
    ).json()
    assert len(filtered) == 1
    assert client.get(f"/subscriptions/{sub_id}", headers=manager_headers).status_code == 200
    assert client.get("/subscriptions/99999", headers=manager_headers).status_code == 404

    assert (
        client.patch(
            f"/subscriptions/{sub_id}",
            json={"used_licenses": 50},
            headers=manager_headers,
        ).status_code
        == 400
    )
    assert (
        client.patch(
            f"/subscriptions/{sub_id}",
            json={"next_renewal_date": (today - timedelta(days=90)).isoformat()},
            headers=manager_headers,
        ).status_code
        == 400
    )

    # Dashboard summary, expenses, and upcoming renewals
    summary = client.get("/dashboard/summary", headers=manager_headers).json()
    assert summary["active_software_subscriptions"] == 1
    assert summary["estimated_monthly_subscription_expenses"] == "10000.00"
    assert summary["estimated_annual_subscription_expenses"] == "120000.00"
    assert summary["estimated_monthly_unused_license_cost"] == "6000.00"

    expenses = client.get("/dashboard/expenses", headers=manager_headers).json()
    assert len(expenses["expenses_by_category"]) == 1
    assert len(expenses["expenses_by_provider"]) == 1
    assert len(expenses["license_utilization"]) == 1

    upcoming = client.get("/dashboard/upcoming-renewals", headers=manager_headers).json()
    assert len(upcoming["upcoming_renewals"]) == 1

    # Recommendations & Reminders work
    recs = client.get("/dashboard/recommendations", headers=manager_headers).json()
    assert len(recs["recommendations"]) == 1
    assert recs["total_potential_monthly_savings_inr"] == "6000.00"

    rem = client.post("/dashboard/send-renewal-reminders", headers=manager_headers).json()
    assert rem["delivery_mode"] == "DRY_RUN"
    assert rem["reminders_processed"] == 1

    # Renew active subscription advances date by 3 months
    renewed = client.post(f"/subscriptions/{sub_id}/renew", headers=manager_headers)
    assert renewed.status_code == 200
    assert len(renewed.json()["renewals"]) == 1
