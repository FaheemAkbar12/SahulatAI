"""Standalone seed script for SahulatAI Firestore / Local JSON database."""

from app.db import db

if __name__ == "__main__":
    counts = db.seed_all()
    print(f"SahulatAI database seeded successfully (mode={db.backend_mode}): {counts}")
