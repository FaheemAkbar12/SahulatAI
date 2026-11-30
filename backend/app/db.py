"""Database abstraction supporting Firebase Firestore with automatic local JSON fallback."""

import json
import logging
from pathlib import Path
from typing import Any

from app.config import settings
from app.seed_data import CIVIC_WORKFLOWS, REGIONAL_OFFICES, SAMPLE_APPLICATIONS

logger = logging.getLogger(__name__)


class LocalStore:
    """Thread-safe-enough JSON-backed store for local/hackathon testing without Firestore keys."""

    def __init__(self, path: Path) -> None:
        self.path = path
        self.path.parent.mkdir(parents=True, exist_ok=True)
        self._data: dict[str, dict[str, Any]] = {
            "civic_workflows": {},
            "regional_offices": {},
            "applications": {},
            "users": {},
        }
        self._load()

    def _load(self) -> None:
        if self.path.exists():
            try:
                raw = json.loads(self.path.read_text(encoding="utf-8"))
                for col in ("civic_workflows", "regional_offices", "applications", "users"):
                    if col in raw and isinstance(raw[col], dict):
                        self._data[col] = raw[col]
            except Exception as exc:
                logger.warning("Failed to load local store, re-initializing: %s", exc)
        # Always keep civic_workflows & regional_offices up to date; remove legacy dummy cases
        for dummy_id in ("SAH-KHP-2026-0101", "SAH-KHP-2026-0102"):
            self._data["applications"].pop(dummy_id, None)
        self.seed()

    def _save(self) -> None:
        self.path.write_text(
            json.dumps(self._data, indent=2, ensure_ascii=False), encoding="utf-8"
        )

    def seed(self) -> dict[str, int]:
        self._data["civic_workflows"] = dict(CIVIC_WORKFLOWS)
        self._data["regional_offices"] = dict(REGIONAL_OFFICES)
        if not self._data["applications"]:
            for app_item in SAMPLE_APPLICATIONS:
                self._data["applications"][app_item["case_id"]] = app_item
        self._save()
        return {
            "civic_workflows": len(self._data["civic_workflows"]),
            "regional_offices": len(self._data["regional_offices"]),
            "applications": len(self._data["applications"]),
        }

    def get_doc(self, collection: str, doc_id: str) -> dict[str, Any] | None:
        return self._data.get(collection, {}).get(doc_id)

    def set_doc(self, collection: str, doc_id: str, data: dict[str, Any]) -> None:
        self._data.setdefault(collection, {})[doc_id] = data
        self._save()

    def list_docs(self, collection: str) -> list[dict[str, Any]]:
        return list(self._data.get(collection, {}).values())

    def update_doc(self, collection: str, doc_id: str, updates: dict[str, Any]) -> dict[str, Any] | None:
        doc = self._data.get(collection, {}).get(doc_id)
        if doc is None:
            return None
        doc.update(updates)
        self._save()
        return doc


class FirestoreDatabase:
    """Unified database wrapper using Firestore when configured, else LocalStore."""

    def __init__(self) -> None:
        self.backend_mode = "local_json"
        self._firestore_client = None
        self._local = LocalStore(settings.LOCAL_STORE_PATH)
        self._init_firestore()

    def _init_firestore(self) -> None:
        if settings.USE_LOCAL_STORE and not (
            settings.GOOGLE_APPLICATION_CREDENTIALS
            and Path(settings.GOOGLE_APPLICATION_CREDENTIALS).exists()
        ):
            logger.info("Using local JSON store at %s", settings.LOCAL_STORE_PATH)
            return

        try:
            import firebase_admin
            from firebase_admin import credentials, firestore

            if not firebase_admin._apps:
                cred_path = settings.GOOGLE_APPLICATION_CREDENTIALS
                if cred_path and Path(cred_path).exists():
                    cred = credentials.Certificate(cred_path)
                    firebase_admin.initialize_app(cred)
                else:
                    firebase_admin.initialize_app(
                        options={"projectId": settings.FIREBASE_PROJECT_ID}
                    )
            self._firestore_client = firestore.client()
            self.backend_mode = "firestore"
            logger.info("Connected to Firebase Firestore (%s)", settings.FIREBASE_PROJECT_ID)
        except Exception as exc:
            logger.warning("Firestore unavailable (%s); falling back to local JSON store.", exc)
            self._firestore_client = None
            self.backend_mode = "local_json"

    def seed_all(self) -> dict[str, int]:
        counts = self._local.seed()
        if self._firestore_client is not None:
            for wf_id, wf_data in CIVIC_WORKFLOWS.items():
                self._firestore_client.collection("civic_workflows").document(wf_id).set(wf_data)
            for off_id, off_data in REGIONAL_OFFICES.items():
                self._firestore_client.collection("regional_offices").document(off_id).set(off_data)
            for app_item in SAMPLE_APPLICATIONS:
                self._firestore_client.collection("applications").document(
                    app_item["case_id"]
                ).set(app_item)
        return counts

    def get_workflow(self, service_type: str) -> dict[str, Any] | None:
        if self._firestore_client is not None:
            snap = self._firestore_client.collection("civic_workflows").document(service_type).get()
            if snap.exists:
                return snap.to_dict()
        return self._local.get_doc("civic_workflows", service_type)

    def list_workflows(self) -> list[dict[str, Any]]:
        if self._firestore_client is not None:
            docs = [d.to_dict() for d in self._firestore_client.collection("civic_workflows").stream()]
            if docs:
                return docs
        return self._local.list_docs("civic_workflows")

    def get_office(self, taluka_key: str) -> dict[str, Any] | None:
        normalized = taluka_key.strip().lower()
        if self._firestore_client is not None:
            snap = self._firestore_client.collection("regional_offices").document(normalized).get()
            if snap.exists:
                return snap.to_dict()
        return self._local.get_doc("regional_offices", normalized)

    def list_offices(self) -> list[dict[str, Any]]:
        if self._firestore_client is not None:
            docs = [d.to_dict() for d in self._firestore_client.collection("regional_offices").stream()]
            if docs:
                return docs
        return self._local.list_docs("regional_offices")

    def save_application(self, case_id: str, data: dict[str, Any]) -> None:
        self._local.set_doc("applications", case_id, data)
        if self._firestore_client is not None:
            self._firestore_client.collection("applications").document(case_id).set(data)

    def get_application(self, case_id: str) -> dict[str, Any] | None:
        if self._firestore_client is not None:
            snap = self._firestore_client.collection("applications").document(case_id).get()
            if snap.exists:
                return snap.to_dict()
        return self._local.get_doc("applications", case_id)

    def list_applications(self) -> list[dict[str, Any]]:
        if self._firestore_client is not None:
            docs = [d.to_dict() for d in self._firestore_client.collection("applications").stream()]
            if docs:
                return sorted(docs, key=lambda x: x.get("created_at", ""), reverse=True)
        docs = self._local.list_docs("applications")
        return sorted(docs, key=lambda x: x.get("created_at", ""), reverse=True)

    def update_application_status(self, case_id: str, status: str) -> dict[str, Any] | None:
        updated = self._local.update_doc("applications", case_id, {"status": status})
        if self._firestore_client is not None:
            ref = self._firestore_client.collection("applications").document(case_id)
            if ref.get().exists:
                ref.update({"status": status})
                return ref.get().to_dict()
        return updated

    def get_user(self, phone: str) -> dict[str, Any] | None:
        key = phone.strip().lower()
        if self._firestore_client is not None:
            snap = self._firestore_client.collection("users").document(key).get()
            if snap.exists:
                return snap.to_dict()
        return self._local.get_doc("users", key)

    def create_user(self, phone: str, user_data: dict[str, Any]) -> None:
        key = phone.strip().lower()
        self._local.set_doc("users", key, user_data)
        if self._firestore_client is not None:
            self._firestore_client.collection("users").document(key).set(user_data)


db = FirestoreDatabase()

if __name__ == "__main__":
    result = db.seed_all()
    print(f"Seeded SahulatAI database ({db.backend_mode}): {result}")
