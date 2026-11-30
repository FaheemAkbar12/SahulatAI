"""FastAPI entrypoint for SahulatAI / SahulatGov Civic & Utility Command Center."""

import hashlib
import io
import re
import secrets
from typing import Annotated
from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from app.agent import run_civic_agent
from app.config import settings
from app.db import db

app = FastAPI(
    title="SahulatAI (SahulatGov) Civic & Utility Command Center",
    description="Voice-first multimodal AI agent for Pakistani civic readiness, utility routing, and RTI generation.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.CORS_ORIGINS + ["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class StatusUpdateBody(BaseModel):
    status: str


class TtsRequestBody(BaseModel):
    text: str
    language: str = "en"


class SignupBody(BaseModel):
    name: str
    phone: str
    taluka: str = "Khairpur"
    language: str = "en"
    password: str


class LoginBody(BaseModel):
    phone: str
    password: str


def _hash_password(password: str, salt: str | None = None) -> str:
    use_salt = salt or secrets.token_hex(8)
    digest = hashlib.sha256(f"{use_salt}:{password}".encode("utf-8")).hexdigest()
    return f"{use_salt}${digest}"


@app.post("/api/auth/signup")
def signup_user(body: SignupBody) -> dict:
    phone = body.phone.strip()
    if not body.name.strip() or not phone or len(body.password) < 4:
        raise HTTPException(
            status_code=400,
            detail="Name, phone/CNIC identifier, and password (min 4 chars) are required.",
        )
    if db.get_user(phone):
        raise HTTPException(status_code=409, detail="An account with this phone/ID already exists. Please log in.")

    user_record = {
        "name": body.name.strip(),
        "phone": phone,
        "taluka": body.taluka,
        "district": "Sukkur" if body.taluka == "Sukkur" else "Khairpur Mirs",
        "language": body.language if body.language in ("en", "ur", "sd") else "en",
        "password_hash": _hash_password(body.password),
    }
    db.create_user(phone, user_record)
    return {
        "user": {k: v for k, v in user_record.items() if k != "password_hash"},
    }


@app.post("/api/auth/login")
def login_user(body: LoginBody) -> dict:
    user = db.get_user(body.phone.strip())
    if not user:
        raise HTTPException(status_code=401, detail="Account not found. Please create a profile first.")
    stored_hash = user.get("password_hash", "")
    salt = stored_hash.split("$")[0] if "$" in stored_hash else ""
    if _hash_password(body.password, salt) != stored_hash:
        raise HTTPException(status_code=401, detail="Incorrect password.")
    return {
        "user": {k: v for k, v in user.items() if k != "password_hash"},
    }


@app.post("/api/tts")
async def text_to_speech(body: TtsRequestBody) -> StreamingResponse:
    """Generate neural MP3 audio for Urdu, Sindhi (Arabic script), or English."""
    import edge_tts

    clean = re.sub(r"[*#_`•]+", " ", body.text).strip()
    if not clean:
        raise HTTPException(status_code=400, detail="Text is required for TTS.")

    # ur-PK-UzmaNeural is a native Pakistani Urdu voice that also handles Arabic/Sindhi script cleanly
    voice = "ur-PK-UzmaNeural" if body.language in ("ur", "sd") else "en-US-AriaNeural"
    communicate = edge_tts.Communicate(clean[:2000], voice)
    audio_buf = io.BytesIO()
    async for chunk in communicate.stream():
        if chunk["type"] == "audio":
            audio_buf.write(chunk["data"])
    audio_buf.seek(0)
    return StreamingResponse(audio_buf, media_type="audio/mpeg")


@app.get("/api/health")
def health_check() -> dict:
    return {
        "status": "ok",
        "service": "SahulatAI",
        "db_mode": db.backend_mode,
        "gemini_configured": bool(
            settings.GEMINI_API_KEY and settings.GEMINI_API_KEY != "your_gemini_api_key_here"
        ),
    }


@app.post("/api/seed")
def seed_database() -> dict:
    counts = db.seed_all()
    return {"status": "seeded", "db_mode": db.backend_mode, "counts": counts}


@app.get("/api/workflows")
def list_workflows() -> dict:
    return {"workflows": db.list_workflows()}


@app.get("/api/offices")
def list_offices() -> dict:
    return {"offices": db.list_offices()}


@app.post("/api/agent/interact")
async def agent_interact(
    message: Annotated[str, Form()] = "",
    language: Annotated[str, Form()] = "en",
    taluka: Annotated[str, Form()] = "Khairpur",
    district: Annotated[str, Form()] = "Khairpur Mirs",
    citizen_name: Annotated[str, Form()] = "Citizen",
    audio: UploadFile | None = File(default=None),
    documents: list[UploadFile] = File(default=[]),
) -> dict:
    """Multimodal endpoint accepting text, recorded audio, and/or document/bill images."""
    audio_bytes: bytes | None = None
    audio_mime: str | None = None
    if audio is not None:
        audio_bytes = await audio.read()
        audio_mime = audio.content_type or "audio/webm"

    image_payloads: list[tuple[bytes, str, str]] = []
    for doc in documents:
        content = await doc.read()
        if content:
            image_payloads.append(
                (content, doc.content_type or "image/jpeg", doc.filename or "document.jpg")
            )

    if not message.strip() and not audio_bytes and not image_payloads:
        raise HTTPException(
            status_code=400,
            detail="Please provide a text message, voice recording, or document image.",
        )

    return run_civic_agent(
        message=message,
        language=language,
        taluka=taluka,
        district=district,
        citizen_name=citizen_name,
        audio_bytes=audio_bytes,
        audio_mime=audio_mime,
        images=image_payloads,
    )


@app.get("/api/cases")
def list_cases() -> dict:
    return {"cases": db.list_applications()}


@app.get("/api/cases/{case_id}")
def get_case(case_id: str) -> dict:
    case = db.get_application(case_id)
    if not case:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found")
    return case


@app.patch("/api/cases/{case_id}/status")
def update_case_status(case_id: str, body: StatusUpdateBody) -> dict:
    allowed = {"Prepared", "Submitted", "Follow-Up Needed"}
    if body.status not in allowed:
        raise HTTPException(
            status_code=400,
            detail=f"Invalid status '{body.status}'. Must be one of {sorted(allowed)}.",
        )
    updated = db.update_application_status(case_id, body.status)
    if not updated:
        raise HTTPException(status_code=404, detail=f"Case {case_id} not found")
    return updated
