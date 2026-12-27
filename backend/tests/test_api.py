import sys
from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker
from sqlalchemy.pool import StaticPool

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.core.config import settings
from app.database import Base, get_db
from app.main import app
from app.seed import seed_database


@pytest.fixture()
def client():
    engine = create_engine(
        "sqlite:///:memory:",
        connect_args={"check_same_thread": False},
        poolclass=StaticPool,
        future=True,
    )
    TestingSessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)
    Base.metadata.create_all(bind=engine)

    with TestingSessionLocal() as db:
        seed_database(db)

    def override_get_db():
        db = TestingSessionLocal()
        try:
            yield db
        finally:
            db.close()

    app.dependency_overrides[get_db] = override_get_db
    settings.RETURN_RESET_TOKEN = True

    with TestClient(app) as test_client:
        yield test_client

    app.dependency_overrides.clear()
    Base.metadata.drop_all(bind=engine)


def login(client: TestClient, email: str, password: str) -> str:
    resp = client.post("/api/auth/login", json={"email": email, "password": password})
    assert resp.status_code == 200, resp.text
    return resp.json()["access_token"]


def auth_header(token: str) -> dict[str, str]:
    return {"Authorization": f"Bearer {token}"}


def test_health_and_root(client: TestClient):
    assert client.get("/").status_code == 200
    assert client.get("/health").json()["status"] == "healthy"


def test_register_login_and_me(client: TestClient):
    reg = client.post(
        "/api/auth/register",
        json={"full_name": "Test User", "email": "testuser@example.com", "password": "Password123"},
    )
    assert reg.status_code == 201, reg.text
    token = reg.json()["access_token"]
    assert reg.json()["user"]["role"] == "employee"

    # Duplicate email rejected
    dup = client.post(
        "/api/auth/register",
        json={"full_name": "Test User 2", "email": "testuser@example.com", "password": "Password123"},
    )
    assert dup.status_code == 409

    # /me works with token and fails without token
    assert client.get("/api/auth/me").status_code == 401
    me = client.get("/api/auth/me", headers=auth_header(token))
    assert me.status_code == 200
    assert me.json()["email"] == "testuser@example.com"


def test_password_reset_flow(client: TestClient):
    req = client.post("/api/auth/forgot-password", json={"email": "employee@peopleflow.io"})
    assert req.status_code == 200
    token = req.json()["reset_token"]
    assert token

    reset = client.post(
        "/api/auth/reset-password",
        json={"token": token, "new_password": "NewPassword99", "confirm_password": "NewPassword99"},
    )
    assert reset.status_code == 200

    # Token cannot be reused
    reused = client.post(
        "/api/auth/reset-password",
        json={"token": token, "new_password": "AnotherPassword99", "confirm_password": "AnotherPassword99"},
    )
    assert reused.status_code == 400

    # Can login with new password
    assert login(client, "employee@peopleflow.io", "NewPassword99")


def test_rbac_enforcement(client: TestClient):
    emp_token = login(client, "employee@peopleflow.io", "EmpFlow@1234")
    hr_token = login(client, "hr@peopleflow.io", "HrFlow@1234")
    admin_token = login(client, "admin@peopleflow.io", "Admin@1234")

    # Employee cannot access dashboard statistics or user management
    assert client.get("/api/dashboard/statistics", headers=auth_header(emp_token)).status_code == 403
    assert client.get("/api/users", headers=auth_header(emp_token)).status_code == 403

    # Employee can only see their own employee record in list
    emp_list = client.get("/api/employees", headers=auth_header(emp_token))
    assert emp_list.status_code == 200
    assert emp_list.json()["total"] == 1
    assert emp_list.json()["items"][0]["email"] == "employee@peopleflow.io"

    # Employee cannot create employee or edit restricted salary
    emp_id = emp_list.json()["items"][0]["id"]
    assert client.put(
        f"/api/employees/{emp_id}",
        json={"salary": 999999},
        headers=auth_header(emp_token),
    ).status_code == 403

    # Employee CAN update permitted fields
    self_upd = client.put(
        "/api/employees/me",
        json={"phone": "+1 (415) 555-8888", "address": "100 Updated St, SF"},
        headers=auth_header(emp_token),
    )
    assert self_upd.status_code == 200
    assert self_upd.json()["phone"] == "+1 (415) 555-8888"

    # HR can view dashboard & employees, but cannot manage users
    assert client.get("/api/dashboard/statistics", headers=auth_header(hr_token)).status_code == 200
    assert client.get("/api/users", headers=auth_header(hr_token)).status_code == 403

    # Admin has full access
    assert client.get("/api/users", headers=auth_header(admin_token)).status_code == 200


def test_employee_crud_search_filter_export(client: TestClient):
    hr_token = login(client, "hr@peopleflow.io", "HrFlow@1234")
    headers = auth_header(hr_token)

    depts = client.get("/api/departments", headers=headers).json()
    eng = next(d for d in depts if d["code"] == "ENG")

    # Create
    create_resp = client.post(
        "/api/employees",
        json={
            "full_name": "Nora Vance",
            "email": "nora.vance@peopleflow.io",
            "phone": "+1 (415) 555-0299",
            "gender": "Female",
            "date_of_birth": "1994-05-12",
            "address": "123 Market St, SF",
            "department_id": eng["id"],
            "designation": "Staff Engineer",
            "joining_date": "2026-01-10",
            "salary": 145000.00,
            "employment_status": "Active",
        },
        headers=headers,
    )
    assert create_resp.status_code == 201, create_resp.text
    emp = create_resp.json()
    assert emp["employee_code"].startswith("EMP-")

    # Search
    search = client.get("/api/employees?search=Nora", headers=headers)
    assert search.status_code == 200
    assert search.json()["total"] == 1

    # Update
    upd = client.put(
        f"/api/employees/{emp['id']}",
        json={"designation": "Principal Engineer", "employment_status": "On Leave"},
        headers=headers,
    )
    assert upd.status_code == 200
    assert upd.json()["designation"] == "Principal Engineer"

    # CSV export
    csv_resp = client.get("/api/employees/export", headers=headers)
    assert csv_resp.status_code == 200
    assert "text/csv" in csv_resp.headers["content-type"]
    assert "Nora Vance" in csv_resp.text

    # Delete
    deleted = client.delete(f"/api/employees/{emp['id']}", headers=headers)
    assert deleted.status_code == 200
    assert client.get(f"/api/employees/{emp['id']}", headers=headers).status_code == 404


def test_department_delete_protection(client: TestClient):
    admin_token = login(client, "admin@peopleflow.io", "Admin@1234")
    headers = auth_header(admin_token)

    depts = client.get("/api/departments", headers=headers).json()
    eng = next(d for d in depts if d["code"] == "ENG")
    assert eng["employee_count"] > 0

    # Cannot delete a department that still has employees assigned
    blocked = client.delete(f"/api/departments/{eng['id']}", headers=headers)
    assert blocked.status_code == 409

    # Create empty department and delete successfully
    created = client.post(
        "/api/departments",
        json={"name": "Temporary Lab", "code": "TMP", "location": "Annex 1"},
        headers=headers,
    )
    assert created.status_code == 201
    dept_id = created.json()["id"]
    assert client.delete(f"/api/departments/{dept_id}", headers=headers).status_code == 200


def test_dashboard_and_contact(client: TestClient):
    # Public contact submission
    contact_resp = client.post(
        "/api/contact",
        json={
            "full_name": "Jordan Blake",
            "email": "jordan@example.com",
            "subject": "Demo request",
            "message": "Interested in trying PeopleFlow for our growing organization.",
        },
    )
    assert contact_resp.status_code == 201

    hr_token = login(client, "hr@peopleflow.io", "HrFlow@1234")
    headers = auth_header(hr_token)

    stats = client.get("/api/dashboard/statistics", headers=headers).json()
    assert stats["total_employees"] == 36
    assert stats["total_departments"] == 8

    analytics = client.get("/api/dashboard/analytics", headers=headers).json()
    assert len(analytics["monthly_registrations"]) == 12
    assert len(analytics["department_distribution"]) >= 7

    activities = client.get("/api/dashboard/recent-activities", headers=headers).json()
    assert len(activities["recent_employees"]) > 0

    messages = client.get("/api/contact", headers=headers).json()
    assert any(m["email"] == "jordan@example.com" for m in messages)
