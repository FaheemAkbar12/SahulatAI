"""Pytest suite for SahulatAI 4 deterministic tools and FastAPI endpoints."""

from fastapi.testclient import TestClient

from app.main import app
from app.tools import (
    analyze_utility_bill_and_route,
    audit_document_readiness,
    generate_journey_packet,
    lookup_regional_office,
)

client = TestClient(app)


def test_audit_detects_spelling_mismatch_and_missing_docs():
    result = audit_document_readiness(
        service_type="domicile_prc",
        uploaded_docs=[
            {"doc_type": "cnic", "father_name": "Muhammad Bux", "expiry_date": "2030-01-01"},
            {"doc_type": "birth_certificate", "father_name": "Mohammad Bakhsh"},
        ],
        user_details={"language": "en", "taluka": "Kingri"},
    )
    assert 0 <= result["readiness_score"] < 100
    assert len(result["missing_items"]) >= 2
    assert any("mismatch" in w.lower() for w in result["warnings"])


def test_utility_bill_routing_sepco_and_ssgc():
    sepco = analyze_utility_bill_and_route(
        utility_type="sepco",
        bill_data={"reference_number": "14-38122-0945112-U", "units_consumed": 650, "previous_avg_units": 180},
        issue_description="Detection bill / overbilling",
        taluka="Gambat",
    )
    assert sepco["anomaly_detected"] is True
    assert "Gambat" in sepco["office_routing"]["office_name"]

    ssgc = analyze_utility_bill_and_route(
        utility_type="ssgc",
        bill_data={"customer_number": "4410293811"},
        issue_description="Low gas pressure",
        taluka="Khairpur",
    )
    assert ssgc["service_type"] == "ssgc_complaint"
    assert "1199" in ssgc["online_portal"]


def test_lookup_all_khairpur_talukas_and_sukkur():
    for taluka in ("Khairpur", "Kingri", "Gambat", "Sobhodero", "Kot Diji", "Faiz Ganj", "Nara", "Thari Mirwah", "Sukkur"):
        office = lookup_regional_office("Khairpur Mirs", taluka, "nadra_cnic")
        assert office["office_name"]
        assert office["handled_locally"] is True


def test_generate_journey_packet_and_api_roundtrip():
    audit = audit_document_readiness("rti_request", [{"doc_type": "cnic"}], {"language": "ur"})
    office = lookup_regional_office("Khairpur Mirs", "Nara", "rti_request")
    packet = generate_journey_packet(
        case_id="SAH-TEST-001",
        citizen_profile={"name": "Ali Raza", "taluka": "Nara", "district": "Khairpur Mirs", "language": "ur"},
        service_type="rti_request",
        audit_result=audit,
        office_info=office,
    )
    assert packet["case_id"] == "SAH-TEST-001"
    assert "page1_checklist" in packet["packet"]
    assert "page2_letter" in packet["packet"]
    assert "page3_routing" in packet["packet"]


def test_api_interact_sindhi_urdu_english(monkeypatch):
    from app.config import settings

    monkeypatch.setattr(settings, "GEMINI_API_KEY", "")
    for lang, prompt in [
        ("sd", "Domicile thahraano aahe, Kingri taluka"),
        ("ur", "بجلی کا بل زیادہ آیا ہے، گمبٹ"),
        ("en", "Need to file an RTI application for school funds in Nara"),
    ]:
        res = client.post(
            "/api/agent/interact",
            data={"message": prompt, "language": lang, "taluka": "Kingri", "citizen_name": "Tariq"},
        )
        assert res.status_code == 200
        data = res.json()
        assert data["language"] == lang
        assert len(data["tool_trace"]) >= 3
        assert data["case_record"]["packet"]["page2_letter"]["body"]


def test_cases_list_and_status_update():
    res = client.get("/api/cases")
    assert res.status_code == 200
    cases = res.json()["cases"]
    assert len(cases) >= 2
    cid = cases[0]["case_id"]

    patch = client.patch(f"/api/cases/{cid}/status", json={"status": "Submitted"})
    assert patch.status_code == 200
    assert patch.json()["status"] == "Submitted"
