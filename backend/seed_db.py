"""Standalone CLI script to seed (or reset and re-seed) the PeopleFlow SQLite database.

Usage:
    python seed_db.py           # Seed dummy data if database is empty
    python seed_db.py --reset   # Drop all tables, recreate schema, and freshly seed
"""

import argparse
import sys
from pathlib import Path

BACKEND_DIR = Path(__file__).resolve().parent
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from app.database import Base, SessionLocal, engine
from app.models import ActivityLog, ContactMessage, Department, Employee, PasswordResetToken, User  # noqa: F401
from app.seed import seed_database


def main() -> None:
    parser = argparse.ArgumentParser(description="Seed PeopleFlow database with dummy data.")
    parser.add_argument(
        "--reset",
        action="store_true",
        help="Drop and recreate all database tables before inserting dummy data.",
    )
    args = parser.parse_args()

    if args.reset:
        print("Resetting database schema...")
        Base.metadata.drop_all(bind=engine)

    Base.metadata.create_all(bind=engine)

    with SessionLocal() as db:
        before = db.query(Employee).count()
        seed_database(db, generate_avatars=True)
        after = db.query(Employee).count()

        if before > 0 and not args.reset:
            print("Database already contains data. Run `python seed_db.py --reset` to refresh all dummy records.")
        else:
            print("Dummy data seeded successfully!")

        print(
            f"Summary -> Users: {db.query(User).count()} | "
            f"Departments: {db.query(Department).count()} | "
            f"Employees: {after} | "
            f"Activity Logs: {db.query(ActivityLog).count()} | "
            f"Contact Inquiries: {db.query(ContactMessage).count()}"
        )


if __name__ == "__main__":
    main()
