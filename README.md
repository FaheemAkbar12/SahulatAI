# SahulatAI (SahulatGov) — Civic & Utility Command Center

Built for **DevFest Pakistan 2026 Buildathon ("Agents of Change")**.

SahulatAI is a voice-first, multimodal AI Civic & Utility Command Center supporting **Sindhi (سنڌي)**, **Urdu (اردو)**, and **English** for citizens in rural and semi-urban Pakistan (with pre-seeded routing for all **8 talukas of Khairpur Mirs District** and **Sukkur Division HQ**).

## Key Features
- **Zero-Rejection Readiness Auditor (`audit_document_readiness`):** Cross-checks uploaded CNIC, B-Form, Birth Certificate, and utility bills against Firestore rules, detects expired cards & spelling mismatches, and outputs a **0–100% Readiness Score**.
- **Utility Bill Analyzer & Router (`analyze_utility_bill_and_route`):** Parses SEPCO/WAPDA electricity and SSGC gas bills and routes complaints to online portals (Roshan Pakistan / Pakistan Citizen Portal / SSGC 1199) or the exact Sub-Division/XEN office.
- **Regional Office Lookup (`lookup_regional_office`):** Maps Khairpur, Kingri, Gambat, Sobhodero, Kot Diji, Faiz Ganj, Nara, Thari Mirwah, and Sukkur to local vs. District HQ offices with official government fees and timings.
- **3-Page Complete Journey Packet (`generate_journey_packet`):** Generates a downloadable PDF (Checklist, Formal Application/RTI Letter, Office Routing & WhatsApp Summary Card) and saves the case to Firestore (with automatic local JSON fallback for zero-friction local testing).

---

## Local Development

### 1. Environment Setup
Copy `.env.example` to `.env` in the project root and add your `GEMINI_API_KEY`:
```bash
cp .env.example .env
```

### 2. Backend (FastAPI + Gemini 2.5 Flash)
```bash
cd backend
python -m venv .venv
# Windows:
.\.venv\Scripts\activate
# macOS/Linux:
# source .venv/bin/activate

pip install -r requirements.txt
python seed_data.py
uvicorn app.main:app --reload --port 8080
```

Run backend tests:
```bash
cd backend
.\.venv\Scripts\pytest -v
```

### 3. Frontend (React + Vite + TypeScript)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173`.

---

## Deployment (Google Cloud Run + Firebase Hosting)

### Deploy Backend to Google Cloud Run
```bash
cd backend
gcloud run deploy sahulat-ai-backend \
  --source . \
  --region asia-south1 \
  --allow-unauthenticated \
  --set-env-vars GEMINI_API_KEY="YOUR_KEY",FIREBASE_PROJECT_ID="YOUR_PROJECT_ID",USE_LOCAL_STORE="false"
```

### Deploy Frontend to Firebase Hosting
```bash
cd frontend
npm run build
cd ..
firebase deploy --only hosting
```

## Deployment (Vercel)

The repository contains a Vercel serverless FastAPI entrypoint in `api/index.py`.

1. Import the repository into Vercel.
2. Leave the framework and build settings as detected by `vercel.json`.
3. Add `GEMINI_API_KEY` to Vercel Project Settings > Environment Variables if Gemini responses are required.
4. Deploy.

The frontend and API are served from the same Vercel domain, so `VITE_API_BASE_URL`
does not need to be configured for normal deployments.
