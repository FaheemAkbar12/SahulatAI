"""Gemini 2.5 Flash multimodal agent with deterministic tool-calling loop and trace logging."""

import logging
import time
import uuid
from typing import Any

from app.config import settings
from app.tools import (
    analyze_utility_bill_and_route,
    audit_document_readiness,
    generate_journey_packet,
    lookup_regional_office,
)

logger = logging.getLogger(__name__)

TOOL_MAP = {
    "audit_document_readiness": audit_document_readiness,
    "analyze_utility_bill_and_route": analyze_utility_bill_and_route,
    "lookup_regional_office": lookup_regional_office,
    "generate_journey_packet": generate_journey_packet,
}

TOOL_FRIENDLY_LABELS = {
    "audit_document_readiness": "Auditing Documents & Checking Cross-Document Consistency",
    "analyze_utility_bill_and_route": "Analyzing Utility Bill & Determining Portal/Office Route",
    "lookup_regional_office": "Querying Khairpur/Sukkur Regional Office Routing",
    "generate_journey_packet": "Generating 3-Page Complete Journey Packet & Saving Case",
}

SYSTEM_INSTRUCTION = """You are SahulatAI (SahulatGov), Pakistan's empathetic, accurate, voice-first Civic & Utility Command Center assistant built for citizens in Khairpur District (its 8 talukas: Khairpur, Kingri, Gambat, Sobhodero, Kot Diji, Faiz Ganj, Nara, Thari Mirwah) and Sukkur Division.

Your mission is ZERO-REJECTION readiness:
1. Understand the citizen's request in Sindhi (سنڌي), Urdu (اردو), or English, whether via text, voice audio, or uploaded document/bill images (CNIC, B-Form, Birth Certificate, SEPCO electricity bill, SSGC gas bill).
2. Extract all visible fields from any uploaded document images or audio (names, father's name, CNIC/B-Form numbers, expiry dates, utility reference numbers, units consumed).
3. ALWAYS call the appropriate backend tools in sequence:
   - First, call `audit_document_readiness` with the inferred `service_type` (`nadra_cnic`, `domicile_prc`, `new_electricity_meter`, `new_gas_meter`, `sepco_overbilling`, `ssgc_complaint`, or `rti_request`), the extracted `uploaded_docs` list, and `user_details` (including `language`). Use `new_electricity_meter` when the citizen wants a new SEPCO electricity meter/connection, and `new_gas_meter` when they want a new SSGC gas meter/connection. Use `sepco_overbilling` / `ssgc_complaint` for billing disputes, defective meters, or low pressure.
   - If it's an electricity (SEPCO/WAPDA) or gas (SSGC) issue (including new meter/connection requests), ALSO call `analyze_utility_bill_and_route` with `issue_description` clearly stating the citizen's request (e.g., "new electricity meter").
   - Call `lookup_regional_office` for the citizen's `taluka` and `service_type`.
   - Finally, call `generate_journey_packet` (always include `issue_summary` inside `citizen_profile` describing the citizen's exact request, e.g., "new electricity meter connection") to save the case and produce the 3-Page Complete Journey Packet.
4. Respond clearly in the user's selected language (`sd` for Sindhi, `ur` for Urdu, `en` for English) with warm, respectful guidance, highlighting any spelling mismatches, missing documents, official government fees (to protect from touts), and exact next steps.
"""


def _detect_effective_language(message: str, selected_lang: str) -> str:
    """Respect explicit sd/ur selection, or auto-detect Sindhi/Urdu script & Romanized cues."""
    if selected_lang in ("sd", "ur"):
        return selected_lang
    text = message or ""
    # Sindhi-specific Unicode letters
    sindhi_chars = set("ٺٻڀڄڇڊڌڍڏڙڦڪڳڱڻ")
    if any(ch in sindhi_chars for ch in text):
        return "sd"
    # General Arabic/Urdu script
    if any("\u0600" <= ch <= "\u06ff" for ch in text):
        return "ur"
    lower = text.lower()
    if any(cue in lower for cue in ("aahe", "thahraano", "wadhik", "aayo aahe", "jo bill", "munhinjo")):
        return "sd"
    if any(cue in lower for cue in ("likhni hai", "banwana hai", "zyada aaya", "batayein", "mujhe")):
        return "ur"
    return "en"


def _infer_service_type(message: str) -> str:
    m = message.lower()
    if any(k in m for k in ("rti", "information", "حق", "معلومات", "act 2016")):
        return "rti_request"
    if any(k in m for k in ("new meter", "new connection", "new electricity", "naya meter", "nawa meter")) and not any(g in m for g in ("gas", "ssgc", "sui", "گیس", "گيس")):
        return "new_electricity_meter"
    if any(k in m for k in ("new meter", "new connection", "new gas")) and any(g in m for g in ("gas", "ssgc", "sui", "گیس", "گيس")):
        return "new_gas_meter"
    if any(k in m for k in ("sepco", "wapda", "bijli", "electricity", "meter", "بجلی", "بجلي", "وڌيڪ بل")):
        return "sepco_overbilling"
    if any(k in m for k in ("ssgc", "gas", "sui", "گیس", "گيس", "پريشر")):
        return "ssgc_complaint"
    if any(k in m for k in ("nadra", "cnic", "b-form", "b form", "شناختي", "شناختی", "نادرا")):
        return "nadra_cnic"
    return "domicile_prc"


def _run_offline_fallback(
    message: str,
    language: str,
    taluka: str,
    district: str,
    citizen_name: str,
    uploaded_filenames: list[str],
) -> dict[str, Any]:
    """Deterministic fallback when GEMINI_API_KEY is not configured, executing all real backend tools."""
    service_type = _infer_service_type(message)
    tool_trace: list[dict[str, Any]] = []

    # Simulate extracted docs from uploaded filenames so demo works out of the box
    uploaded_docs: list[dict[str, Any]] = []
    for fname in uploaded_filenames:
        fl = fname.lower()
        if "b_form" in fl or "bform" in fl:
            uploaded_docs.append({"doc_type": "b_form", "father_name": "Muhammad Bux", "applicant_name": citizen_name})
        elif "birth" in fl:
            uploaded_docs.append({"doc_type": "birth_certificate", "father_name": "Mohammad Bakhsh", "applicant_name": citizen_name})
        elif "cnic" in fl or "nic" in fl:
            uploaded_docs.append({"doc_type": "cnic", "father_name": "Muhammad Bux", "applicant_name": citizen_name, "expiry_date": "2030-05-01"})
        elif "bill" in fl or "sepco" in fl:
            uploaded_docs.append({"doc_type": "electricity_bill", "reference_number": "14-38122-0945112-U"})
        elif "gas" in fl or "ssgc" in fl:
            uploaded_docs.append({"doc_type": "gas_bill", "customer_number": "4410293811"})

    # 1. Audit
    t0 = time.perf_counter()
    audit_res = audit_document_readiness(
        service_type=service_type,
        uploaded_docs=uploaded_docs,
        user_details={"language": language, "taluka": taluka, "name": citizen_name},
    )
    tool_trace.append({
        "step": 1,
        "tool": "audit_document_readiness",
        "label": TOOL_FRIENDLY_LABELS["audit_document_readiness"],
        "status": "completed",
        "duration_ms": round((time.perf_counter() - t0) * 1000, 1),
        "args": {"service_type": service_type, "uploaded_docs_count": len(uploaded_docs)},
        "result_summary": f"Readiness Score: {audit_res['readiness_score']}% | Missing: {len(audit_res['missing_items'])} | Warnings: {len(audit_res['warnings'])}",
    })

    # 2. Utility analysis if applicable
    util_res: dict[str, Any] | None = None
    if service_type in ("sepco_overbilling", "ssgc_complaint"):
        t1 = time.perf_counter()
        util_res = analyze_utility_bill_and_route(
            utility_type="ssgc" if service_type == "ssgc_complaint" else "sepco",
            bill_data={"reference_number": "14-38122-0945112-U", "units_consumed": 520, "previous_avg_units": 180},
            issue_description=message,
            taluka=taluka,
        )
        tool_trace.append({
            "step": len(tool_trace) + 1,
            "tool": "analyze_utility_bill_and_route",
            "label": TOOL_FRIENDLY_LABELS["analyze_utility_bill_and_route"],
            "status": "completed",
            "duration_ms": round((time.perf_counter() - t1) * 1000, 1),
            "args": {"utility_type": util_res["utility_type"], "taluka": taluka},
            "result_summary": f"Portal: {util_res['online_portal']} | Anomaly: {util_res['anomaly_detected']}",
        })

    # 3. Office lookup
    t2 = time.perf_counter()
    office_res = lookup_regional_office(district=district, taluka=taluka, service_type=service_type)
    tool_trace.append({
        "step": len(tool_trace) + 1,
        "tool": "lookup_regional_office",
        "label": TOOL_FRIENDLY_LABELS["lookup_regional_office"],
        "status": "completed",
        "duration_ms": round((time.perf_counter() - t2) * 1000, 1),
        "args": {"district": district, "taluka": taluka, "service_type": service_type},
        "result_summary": f"{office_res['office_name']} (HQ Visit Needed: {office_res['hq_visit_needed']})",
    })

    # 4. Journey packet
    t3 = time.perf_counter()
    case_id = f"SAH-KHP-2026-{uuid.uuid4().hex[:4].upper()}"
    case_record = generate_journey_packet(
        case_id=case_id,
        citizen_profile={"name": citizen_name, "taluka": taluka, "district": district, "language": language, "issue_summary": message},
        service_type=service_type,
        audit_result=audit_res,
        office_info=office_res,
    )
    tool_trace.append({
        "step": len(tool_trace) + 1,
        "tool": "generate_journey_packet",
        "label": TOOL_FRIENDLY_LABELS["generate_journey_packet"],
        "status": "completed",
        "duration_ms": round((time.perf_counter() - t3) * 1000, 1),
        "args": {"case_id": case_id, "service_type": service_type},
        "result_summary": f"Saved {case_id} with 3-Page Journey Packet.",
    })

    score = audit_res["readiness_score"]
    office_name = office_res["office_name"]
    extra_steps = ""
    if util_res and util_res.get("step_by_step_instructions"):
        extra_steps = "\n\n" + "\n".join(util_res["step_by_step_instructions"])

    if language == "sd":
        reply = (
            f"ڀلي ڪري آيا {citizen_name}! توهان جي درخواست ({audit_res['service_title']}) جو مڪمل جائزو ورتو ويو آهي.\n\n"
            f"• تياري اسڪور: {score}%\n"
            f"• لاڳاپيل آفيس: {office_name} ({office_res['address']})\n"
            f"• گهربل يا رهيل شيون: {len(audit_res['missing_items'])}{extra_steps}\n\n"
            f"توهان جو 3-صفحن وارو مڪمل سفر پيڪيٽ (چيڪ لسٽ، درخواست، ۽ روٽنگ گائيڊ) تيار آهي. مھرباني ڪري هيٺ ڏنل پيڪيٽ مان PDF ڊائونلوڊ ڪريو."
        )
    elif language == "ur":
        reply = (
            f"خوش آمدید {citizen_name}! آپ کی درخواست ({audit_res['service_title']}) کا مکمل جائزہ لے لیا گیا ہے۔\n\n"
            f"• تیاری اسکور: {score}%\n"
            f"• متعلقہ دفتر: {office_name} ({office_res['address']})\n"
            f"• غائب دستاویزات: {len(audit_res['missing_items'])}{extra_steps}\n\n"
            f"آپ کا 3 صفحات پر مشتمل مکمل جرنی پیکٹ (چیک لسٹ، رسمی درخواست اور دفتر کی رہنمائی) تیار ہے۔ براہ کرم نیچے سے PDF ڈاؤن لوڈ کریں۔"
        )
    else:
        reply = (
            f"Welcome {citizen_name}! I have audited your request for **{audit_res['service_title']}**.\n\n"
            f"- **Readiness Score:** {score}%\n"
            f"- **Target Office:** {office_name} ({office_res['address']})\n"
            f"- **Missing Items:** {len(audit_res['missing_items'])} | **Warnings:** {len(audit_res['warnings'])}{extra_steps}\n\n"
            f"Your **3-Page Complete Journey Packet** (Checklist, Formal Application/RTI Letter, and Office Routing Guide) is ready below."
        )

    return {
        "reply": reply,
        "language": language,
        "service_type": service_type,
        "readiness_score": score,
        "tool_trace": tool_trace,
        "case_record": case_record,
        "mode": "deterministic_local_tools",
    }


def run_civic_agent(
    message: str,
    language: str = "en",
    taluka: str = "Khairpur",
    district: str = "Khairpur Mirs",
    citizen_name: str = "Citizen",
    audio_bytes: bytes | None = None,
    audio_mime: str | None = None,
    images: list[tuple[bytes, str, str]] | None = None,
) -> dict[str, Any]:
    """Run Gemini 2.5 Flash multimodal agent with tool-calling loop and transparent trace."""
    effective_lang = _detect_effective_language(message, language)
    api_key = settings.GEMINI_API_KEY
    if not api_key or api_key == "your_gemini_api_key_here":
        return _run_offline_fallback(
            message=message or "Need help with civic documents",
            language=effective_lang,
            taluka=taluka,
            district=district,
            citizen_name=citizen_name,
            uploaded_filenames=[img[2] for img in (images or [])],
        )

    try:
        from google import genai
        from google.genai import types

        client = genai.Client(
            api_key=api_key,
            http_options=types.HttpOptions(api_version="v1beta", timeout=15000),
        )
        lang_full = {"sd": "Sindhi (سنڌي)", "ur": "Urdu (اردو)", "en": "English"}[effective_lang]

        parts: list[Any] = [
            types.Part.from_text(
                text=(
                    f"Citizen Profile: Name='{citizen_name}', Taluka='{taluka}', District='{district}', Preferred Language='{effective_lang}' ({lang_full}).\n"
                    f"IMPORTANT: Respond ONLY in {lang_full}!\n"
                    f"Citizen Request: {message or '(See attached audio/document images)'}"
                )
            )
        ]
        if audio_bytes:
            parts.append(types.Part.from_bytes(data=audio_bytes, mime_type=audio_mime or "audio/webm"))
        for img_bytes, img_mime, img_name in images or []:
            parts.append(types.Part.from_text(text=f"Uploaded document image filename: {img_name}"))
            parts.append(types.Part.from_bytes(data=img_bytes, mime_type=img_mime or "image/jpeg"))

        contents: list[Any] = [types.Content(role="user", parts=parts)]
        config = types.GenerateContentConfig(
            system_instruction=SYSTEM_INSTRUCTION,
            tools=[
                audit_document_readiness,
                analyze_utility_bill_and_route,
                lookup_regional_office,
                generate_journey_packet,
            ],
            automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
            temperature=0.2,
        )

        tool_trace: list[dict[str, Any]] = []
        latest_case_record: dict[str, Any] | None = None
        latest_audit: dict[str, Any] | None = None
        final_reply = ""

        # Agentic tool-calling loop (up to 6 turns) with automatic model fallback on 429/503/504/404
        candidate_models = list(
            dict.fromkeys([settings.GEMINI_MODEL, "gemini-3.1-flash-lite", "gemini-3.5-flash-lite", "gemini-3.8-flash"])
        )
        active_model = candidate_models[0]

        for turn in range(6):
            turn_config = config
            if turn == 0:
                turn_config = types.GenerateContentConfig(
                    system_instruction=SYSTEM_INSTRUCTION,
                    tools=[
                        audit_document_readiness,
                        analyze_utility_bill_and_route,
                        lookup_regional_office,
                        generate_journey_packet,
                    ],
                    tool_config=types.ToolConfig(
                        function_calling_config=types.FunctionCallingConfig(mode="ANY")
                    ),
                    automatic_function_calling=types.AutomaticFunctionCallingConfig(disable=True),
                    temperature=0.2,
                )
            response = None
            last_exc: Exception | None = None
            for model_name in candidate_models[candidate_models.index(active_model) :]:
                try:
                    response = client.models.generate_content(
                        model=model_name,
                        contents=contents,
                        config=turn_config,
                    )
                    active_model = model_name
                    break
                except Exception as api_exc:
                    last_exc = api_exc
                    msg_str = str(api_exc)
                    if any(code in msg_str for code in ("429", "RESOURCE_EXHAUSTED", "404", "503", "UNAVAILABLE", "504", "DEADLINE_EXCEEDED")):
                        logger.warning("Model %s unavailable (%s); trying next fallback model.", model_name, msg_str[:120])
                        continue
                    raise
            if response is None:
                if last_exc is not None:
                    raise last_exc
                break

            candidate = response.candidates[0] if response.candidates else None
            if not candidate or not candidate.content:
                break

            contents.append(candidate.content)
            function_calls = [
                p.function_call for p in candidate.content.parts if getattr(p, "function_call", None)
            ]

            if not function_calls:
                final_reply = response.text or ""
                break

            function_response_parts = []
            for fc in function_calls:
                fn_name = fc.name
                fn_args = dict(fc.args) if fc.args else {}
                fn = TOOL_MAP.get(fn_name)
                t_start = time.perf_counter()

                if fn is None:
                    result: dict[str, Any] = {"error": f"Unknown tool {fn_name}"}
                    status = "failed"
                else:
                    try:
                        result = fn(**fn_args)
                        status = "completed"
                        if fn_name == "audit_document_readiness":
                            latest_audit = result
                        elif fn_name == "generate_journey_packet":
                            latest_case_record = result
                    except Exception as tool_exc:
                        logger.exception("Tool %s failed", fn_name)
                        result = {"error": str(tool_exc)}
                        status = "failed"

                if fn_name == "audit_document_readiness":
                    summary_text = f"Readiness Score: {result.get('readiness_score', 0)}% | Missing: {len(result.get('missing_items', []))} | Warnings: {len(result.get('warnings', []))}"
                elif fn_name == "analyze_utility_bill_and_route":
                    summary_text = f"Portal: {result.get('online_portal', 'Local Office')} | Physical Visit: {result.get('physical_visit_recommended', False)}"
                elif fn_name == "lookup_regional_office":
                    summary_text = f"{result.get('office_name', 'Office')} (HQ Visit Needed: {result.get('hq_visit_needed', False)})"
                elif fn_name == "generate_journey_packet":
                    summary_text = f"Saved {result.get('case_id', 'Case')} with 3-Page Journey Packet."
                else:
                    summary_text = "Done"

                tool_trace.append({
                    "step": len(tool_trace) + 1,
                    "tool": fn_name,
                    "label": TOOL_FRIENDLY_LABELS.get(fn_name, fn_name),
                    "status": status,
                    "duration_ms": round((time.perf_counter() - t_start) * 1000, 1),
                    "args": fn_args,
                    "result_summary": summary_text,
                })

                function_response_parts.append(
                    types.Part.from_function_response(name=fn_name, response={"result": result})
                )

            contents.append(types.Content(role="user", parts=function_response_parts))

        # Safety net: if the model still returned 0 tool calls, run deterministic pipeline so trace & packet are always populated
        if not tool_trace:
            fallback_res = _run_offline_fallback(
                message=message or "Need help with civic documents",
                language=effective_lang,
                taluka=taluka,
                district=district,
                citizen_name=citizen_name,
                uploaded_filenames=[img[2] for img in (images or [])],
            )
            if final_reply:
                fallback_res["reply"] = final_reply
            return fallback_res

        return {
            "reply": final_reply or "Your civic request has been processed.",
            "language": effective_lang,
            "service_type": (latest_case_record or {}).get("service_type") or (latest_audit or {}).get("service_type") or _infer_service_type(message),
            "readiness_score": (latest_case_record or latest_audit or {}).get("readiness_score"),
            "tool_trace": tool_trace,
            "case_record": latest_case_record,
            "mode": active_model,
        }

    except Exception as exc:
        logger.warning("Gemini API call failed (%s); falling back to deterministic tools.", exc)
        return _run_offline_fallback(
            message=message or "Need help with civic documents",
            language=effective_lang,
            taluka=taluka,
            district=district,
            citizen_name=citizen_name,
            uploaded_filenames=[img[2] for img in (images or [])],
        )
