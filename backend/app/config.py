"""Application configuration loaded from environment variables."""

import os
from pathlib import Path
from dotenv import load_dotenv

BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR.parent / ".env")
load_dotenv(BASE_DIR / ".env")


class Settings:
    """Simple settings container for SahulatAI backend."""

    GEMINI_API_KEY: str = os.getenv("GEMINI_API_KEY", "").strip()
    GEMINI_MODEL: str = os.getenv("GEMINI_MODEL", "gemini-2.5-flash").strip()
    GOOGLE_APPLICATION_CREDENTIALS: str = os.getenv(
        "GOOGLE_APPLICATION_CREDENTIALS", ""
    ).strip()
    FIREBASE_PROJECT_ID: str = os.getenv("FIREBASE_PROJECT_ID", "sahulat-ai-pakistan").strip()
    USE_LOCAL_STORE: bool = os.getenv("USE_LOCAL_STORE", "true").lower() in (
        "1",
        "true",
        "yes",
    )
    LOCAL_STORE_PATH: Path = (
        Path("/tmp/sahulat_local_store.json")
        if os.getenv("VERCEL") == "1"
        else BASE_DIR / "data" / "local_store.json"
    )
    PORT: int = int(os.getenv("PORT", "8080"))
    CORS_ORIGINS: list[str] = [
        origin.strip()
        for origin in os.getenv(
            "CORS_ORIGINS", "http://localhost:5173,http://127.0.0.1:5173,http://localhost:3000"
        ).split(",")
        if origin.strip()
    ]


settings = Settings()
