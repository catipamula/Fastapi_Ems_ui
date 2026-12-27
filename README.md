# PeopleFlow — Employee Management System

PeopleFlow is a modern, full-stack **Employee Management System (EMS)** built with **React**, **Tailwind CSS**, **FastAPI**, **SQLAlchemy**, and **SQLite**.

It replaces fragile spreadsheets with a centralized, role-governed platform featuring JWT authentication, full Employee & Department CRUD, profile management, interactive Recharts analytics, search/filtering/sorting/pagination, CSV export, password recovery, a fixed sidebar dashboard layout, and a compact, responsive public landing page.

---

## Design System

- **Palette:** Obsidian Charcoal (`#12141A`), Terracotta Coral (`#E05A3A`), Warm Amber (`#D9822B`), Crisp Alabaster (`#F6F7FA`), Pure White (`#FFFFFF`), Secondary Text (`#5A6070`), Border (`#E5E7EE`), Crimson Rose (`#C8284B`) for destructive/error states. Zero green or royal blue anywhere in the interface.
- **Typography:** `Plus Jakarta Sans` (headings) & `DM Sans` (body, tables, forms, buttons).
- **Icons:** Material Icons & Material Icons Outlined.

---

## Screenshots

### Frontend (`frontend/screenshots/`)

| Landing Page | Executive Dashboard |
| :---: | :---: |
| ![Landing Page](frontend/screenshots/01-landing.png) | ![Executive Dashboard](frontend/screenshots/02-dashboard.png) |

| Employee Directory | Departments |
| :---: | :---: |
| ![Employee Directory](frontend/screenshots/03-employees.png) | ![Departments](frontend/screenshots/04-departments.png) |

| Workforce Reports | Contact Inquiries |
| :---: | :---: |
| ![Workforce Reports](frontend/screenshots/05-reports.png) | ![Contact Inquiries](frontend/screenshots/06-inquiries.png) |

| Users & Roles |
| :---: |
| ![Users & Roles](frontend/screenshots/07-users-roles.png) |

### HR Manager View (`frontend/screenshots/`)

Signed in as `hr@peopleflow.io` (`HR MANAGER`) — full workforce management access with **Users & Roles** hidden.

| HR Manager Dashboard |
| :---: |
| ![HR Manager Dashboard](frontend/screenshots/08-hr-manager-dashboard.png) |

### Employee View (`frontend/screenshots/`)

Signed in as `employee@peopleflow.io` (`EMPLOYEE`) — self-service profile and read-only departments directory.

| My Employee Profile | Departments (Read-Only) |
| :---: | :---: |
| ![Employee Profile](frontend/screenshots/09-employee-profile.png) | ![Employee Departments Read-Only](frontend/screenshots/10-employee-departments.png) |

### Backend API Docs (`backend/screenshots/`)

| Authentication Endpoints | Employees & Departments Endpoints |
| :---: | :---: |
| ![Swagger UI Authentication](backend/screenshots/01-swagger-docs.png) | ![Swagger UI Employees & Departments](backend/screenshots/02-swagger-employees-departments.png) |

| Dashboard, Contact & Users Endpoints |
| :---: |
| ![Swagger UI Dashboard, Contact & Users](backend/screenshots/03-swagger-dashboard-contact-users.png) |

---

## Prerequisites

- **Python** `3.10+` (tested with `3.12`)
- **Node.js** `18+` and **npm**

---

## How to Run the Project (Step-by-Step)

You need **two separate terminals** running at the same time — one for the **Backend (FastAPI)** and one for the **Frontend (React/Vite)**.

### Terminal 1 — Run the Backend (FastAPI + SQLite)

#### Windows (PowerShell)

```powershell
cd d:\10kcoders\fastapi\ems_fastapi\backend

# Activate the existing virtual environment (or create it first if missing: python -m venv .venv)
.\.venv\Scripts\Activate.ps1

# First time only: install dependencies & create .env
pip install -r requirements.txt
Copy-Item .env.example .env

# Start the API server
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

*(Without activating `.venv`, you can run directly: `.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000`)*

#### macOS / Linux

```bash
cd backend
python3 -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

- **Backend URL:** `http://127.0.0.1:8000`
- **Health Check:** `http://127.0.0.1:8000/health`
- **Swagger UI Docs:** `http://127.0.0.1:8000/docs`
- **ReDoc:** `http://127.0.0.1:8000/redoc`

---

### Terminal 2 — Run the Frontend (React + Vite + Tailwind CSS)

#### Windows (PowerShell)

```powershell
cd d:\10kcoders\fastapi\ems_fastapi\frontend

# First time only: install dependencies & create .env
npm install
Copy-Item .env.example .env

# Start the Vite dev server
npm run dev -- --host 127.0.0.1 --port 5173
```

#### macOS / Linux

```bash
cd frontend
npm install
cp .env.example .env
npm run dev -- --host 127.0.0.1 --port 5173
```

- **Frontend URL:** `http://127.0.0.1:5173/` (or `http://localhost:5173/`)

> **Tip:** Both `http://localhost:5173` and `http://127.0.0.1:5173` are allowed in `backend/.env` (`CORS_ORIGINS`). Keep the backend terminal running so login, dashboard charts, employee CRUD, avatars, and the contact form all connect to live APIs.

---

## Already Set Up? Quick Restart Commands

If `.venv`, `node_modules`, and `.env` are already present:

```powershell
# Terminal 1 (Backend)
cd d:\10kcoders\fastapi\ems_fastapi\backend
.\.venv\Scripts\uvicorn.exe app.main:app --reload --host 127.0.0.1 --port 8000

# Terminal 2 (Frontend)
cd d:\10kcoders\fastapi\ems_fastapi\frontend
npm run dev -- --host 127.0.0.1 --port 5173
```

---

## Dummy Data & Demo Accounts

When `SEED_DEMO_DATA=true`, the backend automatically populates **8 departments**, **36 employees** (with monogram SVG avatars in `backend/uploads/avatars/` covering all 5 employment statuses), **5 user accounts**, **18 activity logs**, and **6 contact inquiries** on first startup.

To reset and re-seed fresh dummy data at any time:

```powershell
cd backend
.\.venv\Scripts\python.exe seed_db.py --reset
```

| Role | Email | Password | Access Level |
| :--- | :--- | :--- | :--- |
| **Admin** | `admin@peopleflow.io` | `Admin@1234` | Complete access: Dashboard, Employees, Departments, Reports, Inquiries, Users & Roles |
| **HR Manager** | `hr@peopleflow.io` | `HrFlow@1234` | Dashboard, Employees CRUD & CSV export, Departments CRUD, Reports, Inquiries |
| **HR Manager** | `omar.farooq@peopleflow.io` | `HrFlow@1234` | Same HR Manager access |
| **Employee** | `employee@peopleflow.io` | `EmpFlow@1234` | Own employee profile (view + edit contact info), Departments (read-only), Account settings |
| **Employee** | `marcus.vance@peopleflow.io` | `EmpFlow@1234` | Same Employee access |

---

## Project Structure

```text
ems_fastapi/
├── backend/
│   ├── app/
│   │   ├── core/          # config.py, security.py (JWT + bcrypt)
│   │   ├── dependencies/  # deps.py (auth & RBAC dependencies)
│   │   ├── models/        # SQLAlchemy ORM models (6 relational tables)
│   │   ├── routers/       # auth, employees, departments, dashboard, contact, users
│   │   ├── schemas/       # Pydantic v2 validation schemas
│   │   ├── services/      # auth, activity, dashboard, common helpers
│   │   ├── database.py    # SQLite engine + PRAGMA foreign_keys=ON
│   │   ├── main.py        # FastAPI app, CORS, lifespan seeding, static uploads
│   │   └── seed.py        # Idempotent dummy data & SVG avatar generator
│   ├── tests/
│   │   └── test_api.py    # Pytest API & RBAC test suite
│   ├── screenshots/       # Captured FastAPI Swagger UI screenshots
│   ├── uploads/avatars/   # Generated monogram & uploaded profile pictures
│   ├── seed_db.py         # Standalone CLI script to seed or --reset the database
│   ├── .env.example
│   └── requirements.txt
└── frontend/
    ├── screenshots/       # Captured website UI screenshots
    ├── src/
    │   ├── components/    # Avatar, Badge, Feedback, Logo, Modal, Pagination, PasswordStrength
    │   ├── context/       # AuthContext, ToastContext
    │   ├── hooks/         # useDebounce
    │   ├── layouts/       # NavBar, AuthLayout, DashboardLayout (fixed sidebar & header)
    │   ├── pages/         # Landing, Auth, Dashboard, Employees, Detail, Departments, Reports, Messages, Users, Account
    │   ├── routes/        # ProtectedRoute
    │   ├── services/      # Axios client & API modules
    │   ├── utils/         # constants, format helpers
    │   ├── App.jsx
    │   ├── index.css
    │   └── main.jsx
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── postcss.config.js
    ├── tailwind.config.js
    └── vite.config.js
```

---

## Running Tests & Production Build

### Backend API & RBAC Tests

```powershell
cd backend
.\.venv\Scripts\pytest.exe -v
```

### Frontend Production Build Check

```powershell
cd frontend
npm run build
npm run preview
```

---

## Key REST API Endpoints

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/forgot-password`, `POST /api/auth/reset-password`, `GET /api/auth/me`, `PUT /api/auth/me`, `POST /api/auth/change-password`
- **Employees:** `GET /api/employees`, `POST /api/employees`, `GET /api/employees/export`, `GET /api/employees/me`, `PUT /api/employees/me`, `GET /api/employees/{id}`, `PUT /api/employees/{id}`, `POST /api/employees/{id}/avatar`, `DELETE /api/employees/{id}`
- **Departments:** `GET /api/departments`, `POST /api/departments`, `GET /api/departments/{id}`, `PUT /api/departments/{id}`, `POST /api/departments/{id}/assign`, `DELETE /api/departments/{id}`
- **Dashboard:** `GET /api/dashboard/statistics`, `GET /api/dashboard/analytics`, `GET /api/dashboard/recent-activities`
- **Contact:** `POST /api/contact`, `GET /api/contact`, `PATCH /api/contact/{id}/read`, `DELETE /api/contact/{id}`
- **Users (Admin):** `GET /api/users`, `POST /api/users`, `PUT /api/users/{id}`, `DELETE /api/users/{id}`

---

## Environment Variables

### `backend/.env`

| Variable | Default (Dev) | Purpose |
| :--- | :--- | :--- |
| `CORS_ORIGINS` | `http://localhost:5173,http://127.0.0.1:5173` | Allowed frontend origins |
| `DATABASE_URL` | `sqlite:///./peopleflow.db` | SQLite database file path |
| `JWT_SECRET_KEY` | dev secret | Signing key for JWT access tokens |
| `SEED_DEMO_DATA` | `true` | Auto-seed dummy records when DB is empty |
| `RETURN_RESET_TOKEN` | `true` | Return reset token in response for local testing |

### `frontend/.env`

| Variable | Default (Dev) | Purpose |
| :--- | :--- | :--- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api` | FastAPI backend API base URL |
| `VITE_ASSET_BASE_URL` | `http://127.0.0.1:8000` | Base URL for uploaded/generated avatar images |

---

## Troubleshooting

- **Network / CORS error on login:** Ensure the backend is running on port `8000` and `CORS_ORIGINS` in `backend/.env` includes the exact frontend URL you opened (`localhost` vs `127.0.0.1`).
- **Avatars look outdated after a palette change:** Hard-refresh the browser (`Ctrl + Shift + R`).
- **PowerShell blocks `Activate.ps1`:** Call the venv executables directly (`.\.venv\Scripts\uvicorn.exe`, `.\.venv\Scripts\python.exe`, `.\.venv\Scripts\pytest.exe`).
- **Port already in use:** Change `--port 8001` (and update `frontend/.env`) or stop the process using port `8000` / `5173`.

---

## Security Notes

- Passwords are hashed using **bcrypt** (12 rounds) and never stored in plaintext.
- Reset tokens are stored strictly as **SHA-256 hashes** with expiration and single-use enforcement.
- Role-based access control is enforced server-side on every protected FastAPI route.
- Set `RETURN_RESET_TOKEN=false`, `SEED_DEMO_DATA=false`, and generate a strong `JWT_SECRET_KEY` before deploying to production.
