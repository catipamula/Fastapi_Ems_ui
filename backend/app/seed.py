"""Idempotent database seeder with rich dummy data for PeopleFlow EMS."""

from datetime import date, datetime, timedelta, timezone
from decimal import Decimal
from pathlib import Path

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import BASE_DIR
from app.core.security import hash_password
from app.models import ActivityLog, ContactMessage, Department, Employee, User

AVATARS_DIR = BASE_DIR / "uploads" / "avatars"

# Strictly derived from the Obsidian + Terracotta + Warm Amber + Crimson palette
AVATAR_THEMES = [
    ("#12141A", "#FFFFFF", "#E05A3A"),  # Obsidian + Terracotta
    ("#E05A3A", "#FFFFFF", "#12141A"),  # Terracotta + Obsidian
    ("#D9822B", "#FFFFFF", "#12141A"),  # Warm Amber + Obsidian
    ("#333A4A", "#FAFBFD", "#E05A3A"),  # Slate Charcoal + Terracotta
    ("#C8284B", "#FFFFFF", "#F6B8A8"),  # Crimson Rose + Soft Coral
    ("#1F2430", "#F6F7FA", "#D9822B"),  # Dark Graphite + Amber
    ("#A1341B", "#FFFFFF", "#FEF6EC"),  # Deep Terracotta + Ivory
]

DEPARTMENTS = [
    {
        "name": "Engineering",
        "code": "ENG",
        "description": "Core platform architecture, backend APIs, web engineering, and infrastructure reliability.",
        "location": "Tower A · Floor 6",
    },
    {
        "name": "Product & Design",
        "code": "PRD",
        "description": "Product strategy, user experience research, design systems, and interface craft.",
        "location": "Tower A · Floor 4",
    },
    {
        "name": "People & Culture",
        "code": "HR",
        "description": "Talent acquisition, onboarding, employee relations, learning, and organizational growth.",
        "location": "Tower B · Floor 2",
    },
    {
        "name": "Finance & Legal",
        "code": "FIN",
        "description": "Financial planning, payroll governance, compliance, audit, and corporate contracts.",
        "location": "Tower B · Floor 5",
    },
    {
        "name": "Operations",
        "code": "OPS",
        "description": "Workplace systems, vendor coordination, process optimization, and security logistics.",
        "location": "Tower B · Floor 3",
    },
    {
        "name": "Marketing & Brand",
        "code": "MKT",
        "description": "Brand storytelling, content strategy, digital campaigns, and corporate communications.",
        "location": "Tower A · Floor 3",
    },
    {
        "name": "Sales & Partnerships",
        "code": "SLS",
        "description": "Enterprise accounts, strategic alliances, customer expansion, and revenue operations.",
        "location": "Tower A · Floor 2",
    },
    {
        "name": "Customer Success",
        "code": "CSX",
        "description": "Onboarding enablement, client retention, account health reviews, and technical support.",
        "location": "Tower B · Floor 4",
    },
]


def _days_ago(days: int) -> date:
    return date.today() - timedelta(days=days)


def _ts_hours_ago(hours: int) -> datetime:
    return datetime.now(timezone.utc) - timedelta(hours=hours)


EMPLOYEES_DATA = [
    # Engineering (8)
    ("Aarav Mehta", "aarav.mehta@peopleflow.io", "+1 (415) 555-0101", "Male", "1991-04-12", "742 Valencia St, San Francisco, CA", "ENG", "Principal Software Architect", 342, "158000.00", "Active"),
    ("Elena Rostova", "elena.rostova@peopleflow.io", "+1 (415) 555-0102", "Female", "1993-08-22", "185 Berry St, San Francisco, CA", "ENG", "Senior Backend Engineer", 292, "138500.00", "Active"),
    ("Marcus Vance", "marcus.vance@peopleflow.io", "+1 (415) 555-0103", "Male", "1995-01-19", "410 Townsend St, San Francisco, CA", "ENG", "Frontend Engineer", 240, "118000.00", "Active"),
    ("Priya Nair", "employee@peopleflow.io", "+1 (415) 555-0104", "Female", "1996-11-05", "920 Market St, San Francisco, CA", "ENG", "Full-Stack Developer", 185, "114000.00", "Active"),
    ("Lucas Lindqvist", "lucas.lindqvist@peopleflow.io", "+1 (415) 555-0105", "Male", "1992-07-08", "250 Brannan St, San Francisco, CA", "ENG", "DevOps & Cloud Engineer", 132, "129000.00", "On Leave"),
    ("Nadia Haddad", "nadia.haddad@peopleflow.io", "+1 (415) 555-0106", "Female", "1997-03-14", "555 Mission St, San Francisco, CA", "ENG", "QA Automation Engineer", 18, "96500.00", "Active"),
    ("Devon Brooks", "devon.brooks@peopleflow.io", "+1 (415) 555-0107", "Male", "1989-12-30", "1300 Clay St, Oakland, CA", "ENG", "Staff Data Engineer", 350, "149000.00", "Resigned"),
    ("Rohan Kulkarni", "rohan.kulkarni@peopleflow.io", "+1 (415) 555-0108", "Male", "1994-09-21", "380 Brannan St, San Francisco, CA", "ENG", "Platform Security Engineer", 62, "133000.00", "Active"),

    # Product & Design (5)
    ("Camille Laurent", "camille.laurent@peopleflow.io", "+1 (415) 555-0110", "Female", "1990-06-18", "301 Howard St, San Francisco, CA", "PRD", "VP of Product Design", 315, "152000.00", "Active"),
    ("Kenji Takahashi", "kenji.takahashi@peopleflow.io", "+1 (415) 555-0111", "Male", "1994-02-27", "88 King St, San Francisco, CA", "PRD", "Senior Product Manager", 255, "134000.00", "Active"),
    ("Soraia Mendes", "soraia.mendes@peopleflow.io", "+1 (415) 555-0112", "Female", "1996-09-09", "610 16th St, San Francisco, CA", "PRD", "UX Researcher", 105, "108500.00", "Active"),
    ("Jordan Rivera", "jordan.rivera@peopleflow.io", "+1 (415) 555-0113", "Other", "1998-05-03", "1120 Folsom St, San Francisco, CA", "PRD", "UI Design Systems Specialist", 11, "102000.00", "Active"),
    ("Tessa Alverez", "tessa.alverez@peopleflow.io", "+1 (415) 555-0114", "Female", "1993-04-17", "290 Utah St, San Francisco, CA", "PRD", "Product Analyst", 174, "106000.00", "Active"),

    # People & Culture (4)
    ("Claire Bennett", "hr@peopleflow.io", "+1 (415) 555-0120", "Female", "1988-10-15", "450 Sutter St, San Francisco, CA", "HR", "Head of People & Culture", 332, "142000.00", "Active"),
    ("Omar Farooq", "omar.farooq@peopleflow.io", "+1 (415) 555-0121", "Male", "1993-01-25", "77 Beale St, San Francisco, CA", "HR", "Talent Acquisition Lead", 202, "98000.00", "Active"),
    ("Hannah Osei", "hannah.osei@peopleflow.io", "+1 (415) 555-0122", "Female", "1995-07-11", "215 Fremont St, San Francisco, CA", "HR", "HR Operations Partner", 24, "87500.00", "Active"),
    ("Maya Lin", "maya.lin@peopleflow.io", "+1 (415) 555-0123", "Female", "1991-02-09", "505 Montgomery St, San Francisco, CA", "HR", "People Analytics Specialist", 118, "109000.00", "Active"),

    # Finance & Legal (4)
    ("Arthur Pendelton", "arthur.pendelton@peopleflow.io", "+1 (415) 555-0130", "Male", "1985-03-04", "101 California St, San Francisco, CA", "FIN", "Director of Finance", 355, "164000.00", "Active"),
    ("Mei-Ling Zhou", "meiling.zhou@peopleflow.io", "+1 (415) 555-0131", "Female", "1992-12-01", "50 Fremont St, San Francisco, CA", "FIN", "Senior Financial Analyst", 215, "116000.00", "Active"),
    ("David Kowalski", "david.kowalski@peopleflow.io", "+1 (415) 555-0132", "Male", "1987-08-19", "345 Spear St, San Francisco, CA", "FIN", "Corporate Legal Counsel", 150, "148000.00", "Inactive"),
    ("Nikhil Rao", "nikhil.rao@peopleflow.io", "+1 (415) 555-0133", "Male", "1994-11-11", "44 Montgomery St, San Francisco, CA", "FIN", "Payroll & Compliance Lead", 88, "103500.00", "Active"),

    # Operations (4)
    ("Isabella Conti", "isabella.conti@peopleflow.io", "+1 (415) 555-0140", "Female", "1990-11-28", "600 Montgomery St, San Francisco, CA", "OPS", "Operations Director", 300, "139000.00", "Active"),
    ("Tariq Al-Mansoor", "tariq.mansoor@peopleflow.io", "+1 (415) 555-0141", "Male", "1994-04-06", "199 Fremont St, San Francisco, CA", "OPS", "IT & Workplace Manager", 142, "104000.00", "Active"),
    ("Rachel Kim", "rachel.kim@peopleflow.io", "+1 (415) 555-0142", "Female", "1996-02-14", "400 Howard St, San Francisco, CA", "OPS", "Logistics Coordinator", 74, "82000.00", "On Leave"),
    ("Gavin Harper", "gavin.harper@peopleflow.io", "+1 (415) 555-0143", "Male", "1990-06-30", "1450 Broadway, Oakland, CA", "OPS", "Facilities Supervisor", 275, "79000.00", "Terminated"),

    # Marketing & Brand (4)
    ("Sophia Sterling", "admin@peopleflow.io", "+1 (415) 555-0150", "Female", "1989-05-20", "1 Market St, San Francisco, CA", "MKT", "Chief Operating Administrator", 360, "172000.00", "Active"),
    ("Mateo Silva", "mateo.silva@peopleflow.io", "+1 (415) 555-0151", "Male", "1993-10-08", "222 Second St, San Francisco, CA", "MKT", "Brand Strategy Manager", 162, "111000.00", "Active"),
    ("Amara Diallo", "amara.diallo@peopleflow.io", "+1 (415) 555-0152", "Female", "1997-06-29", "835 Market St, San Francisco, CA", "MKT", "Content & Communications Lead", 6, "94000.00", "Active"),
    ("Chloe Donovan", "chloe.donovan@peopleflow.io", "+1 (415) 555-0153", "Female", "1995-03-19", "645 Harrison St, San Francisco, CA", "MKT", "Growth Marketing Analyst", 45, "91000.00", "Active"),

    # Sales & Partnerships (4)
    ("Sebastian Cole", "sebastian.cole@peopleflow.io", "+1 (415) 555-0160", "Male", "1991-09-16", "525 Market St, San Francisco, CA", "SLS", "Enterprise Account Director", 268, "141000.00", "Active"),
    ("Freya Lindholm", "freya.lindholm@peopleflow.io", "+1 (415) 555-0161", "Female", "1994-12-12", "180 Sansome St, San Francisco, CA", "SLS", "Strategic Partnerships Manager", 95, "119500.00", "Active"),
    ("Ethan Caldwell", "ethan.caldwell@peopleflow.io", "+1 (415) 555-0162", "Male", "1992-03-23", "700 Pine St, San Francisco, CA", "SLS", "Revenue Operations Analyst", 52, "99000.00", "Inactive"),
    ("Zoe Patel", "zoe.patel@peopleflow.io", "+1 (415) 555-0163", "Female", "1996-08-02", "121 Spear St, San Francisco, CA", "SLS", "Solutions Consultant", 14, "112000.00", "Active"),

    # Customer Success (3)
    ("Liam O'Connor", "liam.oconnor@peopleflow.io", "+1 (415) 555-0170", "Male", "1992-01-30", "350 Mission St, San Francisco, CA", "CSX", "Customer Success Director", 224, "132000.00", "Active"),
    ("Aisha Mensah", "aisha.mensah@peopleflow.io", "+1 (415) 555-0171", "Female", "1995-11-18", "535 Mission St, San Francisco, CA", "CSX", "Enterprise Onboarding Manager", 126, "101500.00", "Active"),
    ("Samir Kapoor", "samir.kapoor@peopleflow.io", "+1 (415) 555-0172", "Other", "1997-04-25", "795 Folsom St, San Francisco, CA", "CSX", "Client Enablement Specialist", 9, "88500.00", "Active"),
]

CONTACT_MESSAGES = [
    (
        "Victoria Hayes",
        "victoria.hayes@meridianhq.com",
        "Enterprise onboarding inquiry",
        "Hello PeopleFlow team, we are evaluating a centralized HR platform for 420 employees across three offices. Could we schedule a walkthrough of your role permissions and CSV reporting?",
        False,
        3,
    ),
    (
        "Daniel Mercer",
        "d.mercer@kestrelstudio.co",
        "Department restructuring support",
        "We are planning to split our Product & Design team into two distinct departments. Does PeopleFlow prevent accidental deletion while staff are still assigned?",
        False,
        14,
    ),
    (
        "Priya Sharma",
        "priya.sharma@ateliercorp.in",
        "API integration with payroll",
        "We noticed the FastAPI Swagger documentation is built in. Do you support read-only JWT tokens for syncing employee rosters with our payroll vendor?",
        False,
        26,
    ),
    (
        "Ananya Rao",
        "ananya@velvetlabs.io",
        "Security & JWT documentation",
        "Our IT review board would like to know more about password hashing, session lifetimes, and audit logging inside PeopleFlow.",
        True,
        42,
    ),
    (
        "Thomas Gallagher",
        "tgallagher@northbridge.org",
        "Feedback on the dashboard analytics",
        "Just wanted to commend how clean and readable the department distribution and monthly registration charts are. Zero visual clutter!",
        True,
        88,
    ),
    (
        "Grace Sterling-Wu",
        "grace@harborworks.co",
        "Migration from Google Sheets",
        "We currently track 180 staff members in spreadsheets and would love guidance on importing them into PeopleFlow using the REST API.",
        True,
        140,
    ),
]


def _initials(name: str) -> str:
    parts = [p for p in name.replace("'", " ").split() if p]
    return "".join(p[0].upper() for p in parts[:2]) or "PF"


def _generate_avatar_svg(emp_code: str, full_name: str, idx: int) -> str:
    """Create a crisp editorial monogram avatar SVG locally inside uploads/avatars/."""
    AVATARS_DIR.mkdir(parents=True, exist_ok=True)
    bg, fg, accent = AVATAR_THEMES[idx % len(AVATAR_THEMES)]
    initials = _initials(full_name)
    filename = f"{emp_code.lower()}_avatar.svg"
    svg = f"""<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128" width="128" height="128">
  <rect width="128" height="128" rx="64" fill="{bg}"/>
  <circle cx="102" cy="26" r="34" fill="{accent}" opacity="0.22"/>
  <circle cx="24" cy="112" r="28" fill="{accent}" opacity="0.16"/>
  <circle cx="64" cy="64" r="54" fill="none" stroke="{accent}" stroke-width="2" opacity="0.38"/>
  <text x="64" y="75" text-anchor="middle" font-family="Plus Jakarta Sans, DM Sans, Arial, sans-serif" font-size="40" font-weight="700" fill="{fg}" letter-spacing="1">{initials}</text>
</svg>
"""
    (AVATARS_DIR / filename).write_text(svg, encoding="utf-8")
    return f"/uploads/avatars/{filename}"


def seed_database(db: Session, *, generate_avatars: bool = True) -> None:
    """Populate initial demo data if the database is empty."""
    existing_users = db.scalar(select(func.count(User.id))) or 0
    existing_depts = db.scalar(select(func.count(Department.id))) or 0
    if existing_users > 0 or existing_depts > 0:
        return

    # 1. Demo user accounts (1 Admin, 2 HR Managers, 2 Employees)
    admin = User(
        full_name="Sophia Sterling",
        email="admin@peopleflow.io",
        hashed_password=hash_password("Admin@1234"),
        role="admin",
        is_active=True,
        last_login_at=_ts_hours_ago(1),
        created_at=_ts_hours_ago(320),
    )
    hr_user = User(
        full_name="Claire Bennett",
        email="hr@peopleflow.io",
        hashed_password=hash_password("HrFlow@1234"),
        role="hr_manager",
        is_active=True,
        last_login_at=_ts_hours_ago(4),
        created_at=_ts_hours_ago(290),
    )
    hr_user_2 = User(
        full_name="Omar Farooq",
        email="omar.farooq@peopleflow.io",
        hashed_password=hash_password("HrFlow@1234"),
        role="hr_manager",
        is_active=True,
        last_login_at=_ts_hours_ago(19),
        created_at=_ts_hours_ago(210),
    )
    emp_user = User(
        full_name="Priya Nair",
        email="employee@peopleflow.io",
        hashed_password=hash_password("EmpFlow@1234"),
        role="employee",
        is_active=True,
        last_login_at=_ts_hours_ago(8),
        created_at=_ts_hours_ago(180),
    )
    emp_user_2 = User(
        full_name="Marcus Vance",
        email="marcus.vance@peopleflow.io",
        hashed_password=hash_password("EmpFlow@1234"),
        role="employee",
        is_active=True,
        last_login_at=_ts_hours_ago(32),
        created_at=_ts_hours_ago(160),
    )
    db.add_all([admin, hr_user, hr_user_2, emp_user, emp_user_2])
    db.flush()

    user_by_email = {
        admin.email: admin,
        hr_user.email: hr_user,
        hr_user_2.email: hr_user_2,
        emp_user.email: emp_user,
        emp_user_2.email: emp_user_2,
    }

    # 2. Departments
    dept_by_code: dict[str, Department] = {}
    for dept_data in DEPARTMENTS:
        dept = Department(**dept_data)
        db.add(dept)
        db.flush()
        dept_by_code[dept.code] = dept

    # 3. Employees
    created_employees: list[Employee] = []
    for idx, row in enumerate(EMPLOYEES_DATA, start=1):
        (
            full_name,
            email,
            phone,
            gender,
            dob_str,
            address,
            dept_code,
            designation,
            days_ago_joined,
            salary_str,
            emp_status,
        ) = row
        code = f"EMP-{idx:04d}"
        avatar_url = _generate_avatar_svg(code, full_name, idx - 1) if generate_avatars else None
        linked_user = user_by_email.get(email)
        emp = Employee(
            employee_code=code,
            user_id=linked_user.id if linked_user else None,
            full_name=full_name,
            email=email,
            phone=phone,
            profile_picture=avatar_url,
            gender=gender,
            date_of_birth=date.fromisoformat(dob_str),
            address=address,
            department_id=dept_by_code[dept_code].id,
            designation=designation,
            joining_date=_days_ago(days_ago_joined),
            salary=Decimal(salary_str),
            employment_status=emp_status,
            created_at=_ts_hours_ago(max(2, days_ago_joined * 18 // 10)),
        )
        db.add(emp)
        created_employees.append(emp)
    db.flush()

    # 4. Activity logs
    activities = [
        (hr_user.id, "created", "employee", created_employees[27].id, "Added Amara Diallo (EMP-0028) to Marketing & Brand", 3),
        (hr_user.id, "created", "employee", created_employees[35].id, "Added Samir Kapoor (EMP-0036) to Customer Success", 7),
        (hr_user_2.id, "created", "employee", created_employees[11].id, "Added Jordan Rivera (EMP-0012) to Product & Design", 11),
        (hr_user.id, "created", "employee", created_employees[32].id, "Added Zoe Patel (EMP-0033) to Sales & Partnerships", 16),
        (hr_user_2.id, "created", "employee", created_employees[5].id, "Added Nadia Haddad (EMP-0006) to Engineering", 22),
        (hr_user.id, "created", "employee", created_employees[15].id, "Added Hannah Osei (EMP-0016) to People & Culture", 34),
        (admin.id, "updated", "employee", created_employees[4].id, "Updated employment status for Lucas Lindqvist (EMP-0005) to On Leave", 40),
        (emp_user.id, "self_updated", "employee", created_employees[3].id, "Priya Nair updated their personal contact details", 48),
        (hr_user.id, "updated", "employee", created_employees[1].id, "Promoted Elena Rostova (EMP-0002) to Senior Backend Engineer", 66),
        (admin.id, "updated", "employee", created_employees[19].id, "Updated record for David Kowalski (EMP-0020) to Inactive", 82),
        (emp_user_2.id, "self_updated", "employee", created_employees[2].id, "Marcus Vance updated residential address", 96),
        (admin.id, "updated", "employee", created_employees[24].id, "Offboarded Gavin Harper (EMP-0025) from Operations", 120),
        (admin.id, "created", "department", dept_by_code["CSX"].id, "Created department Customer Success (CSX)", 135),
        (admin.id, "created", "department", dept_by_code["SLS"].id, "Created department Sales & Partnerships (SLS)", 150),
        (admin.id, "created", "department", dept_by_code["MKT"].id, "Created department Marketing & Brand (MKT)", 168),
        (admin.id, "updated", "department", dept_by_code["ENG"].id, "Updated location for Engineering (ENG) to Tower A · Floor 6", 190),
        (admin.id, "created", "department", dept_by_code["PRD"].id, "Created department Product & Design (PRD)", 215),
        (admin.id, "created", "department", dept_by_code["OPS"].id, "Created department Operations (OPS)", 240),
    ]
    for user_id, action, entity_type, entity_id, description, hours_ago in activities:
        db.add(
            ActivityLog(
                user_id=user_id,
                action=action,
                entity_type=entity_type,
                entity_id=entity_id,
                description=description,
                created_at=_ts_hours_ago(hours_ago),
            )
        )

    # 5. Contact messages
    for full_name, email, subject, message, is_read, hours_ago in CONTACT_MESSAGES:
        db.add(
            ContactMessage(
                full_name=full_name,
                email=email,
                subject=subject,
                message=message,
                is_read=is_read,
                created_at=_ts_hours_ago(hours_ago),
            )
        )

    db.commit()
