"""Four deterministic civic & utility agent tools for SahulatAI."""

from datetime import date, datetime, timezone
import difflib
import re
import uuid
from typing import Any

from app.db import db


def _normalize_name(value: str | None) -> str:
    if not value:
        return ""
    return re.sub(r"\s+", " ", value.strip().lower())


def _is_expired(expiry_str: str | None) -> bool:
    if not expiry_str:
        return False
    for fmt in ("%Y-%m-%d", "%d-%m-%Y", "%d/%m/%Y", "%Y/%m/%d"):
        try:
            exp_date = datetime.strptime(expiry_str.strip(), fmt).date()
            return exp_date < date.today()
        except ValueError:
            continue
    return False


def _lang_msg(lang: str, en: str, ur: str, sd: str) -> str:
    if lang == "ur":
        return ur
    if lang == "sd":
        return sd
    return en


def audit_document_readiness(
    service_type: str,
    uploaded_docs: list[dict[str, Any]],
    user_details: dict[str, Any],
) -> dict[str, Any]:
    """Cross-check uploaded document fields against Firestore rules for a civic service.

    Detects missing documents, expired cards, and cross-document discrepancies
    (e.g., father's name spelling mismatch between B-Form and Birth Certificate),
    calculating a Readiness Score (0-100%) in Sindhi, Urdu, or English.
    """
    lang = (user_details or {}).get("language", "en").lower()
    if lang not in ("en", "ur", "sd"):
        lang = "en"

    workflow = db.get_workflow(service_type)
    if not workflow:
        workflow = db.get_workflow("domicile_prc")
        service_type = "domicile_prc"

    required_docs = workflow.get("required_documents", [])
    uploaded_by_type: dict[str, dict[str, Any]] = {}
    for doc in uploaded_docs or []:
        dtype = str(doc.get("doc_type", "")).strip().lower()
        if dtype:
            uploaded_by_type[dtype] = doc

    checklist: list[dict[str, Any]] = []
    missing_items: list[str] = []
    warnings: list[str] = []
    verified_weight = 0
    total_weight = 0

    for req in required_docs:
        dtype = req["doc_type"]
        weight = 25 if req.get("critical") else 10
        total_weight += weight
        label = req.get(f"label_{lang}", req.get("label_en", dtype))
        doc = uploaded_by_type.get(dtype)

        if not doc:
            missing_items.append(label)
            checklist.append(
                {
                    "doc_type": dtype,
                    "name": label,
                    "status": "missing",
                    "original_required": req.get("original_required", False),
                    "photocopies": req.get("photocopies", 1),
                    "note": _lang_msg(
                        lang,
                        f"Missing — bring {'Original + ' if req.get('original_required') else ''}{req.get('photocopies', 1)} copy/copies.",
                        f"غائب ہے — {'اصل اور ' if req.get('original_required') else ''}{req.get('photocopies', 1)} کاپی ساتھ لائیں۔",
                        f"گم آهي — {'اصل ۽ ' if req.get('original_required') else ''}{req.get('photocopies', 1)} ڪاپي گڏ آڻيو.",
                    ),
                }
            )
            continue

        expiry = doc.get("expiry_date")
        if _is_expired(expiry):
            warnings.append(
                _lang_msg(
                    lang,
                    f"{label} appears expired ({expiry}). Renew before visiting.",
                    f"{label} کی میعاد ختم ہو چکی ہے ({expiry})۔ دفتر جانے سے پہلے تجدید کروائیں۔",
                    f"{label} جي مدي ختم ٿي چڪي آهي ({expiry}). آفيس وڃڻ کان اڳ تجديد ڪرايو.",
                )
            )
            verified_weight += int(weight * 0.4)
            checklist.append(
                {
                    "doc_type": dtype,
                    "name": label,
                    "status": "warning",
                    "original_required": req.get("original_required", False),
                    "photocopies": req.get("photocopies", 1),
                    "note": f"Expired ({expiry})",
                }
            )
        else:
            verified_weight += weight
            checklist.append(
                {
                    "doc_type": dtype,
                    "name": label,
                    "status": "verified",
                    "original_required": req.get("original_required", False),
                    "photocopies": req.get("photocopies", 1),
                    "note": _lang_msg(lang, "Verified from upload", "اپ لوڈ سے تصدیق شدہ", "اپ لوڊ مان تصديق ٿيل"),
                }
            )

    # Cross-document spelling check (father_name & applicant_name)
    father_names: dict[str, str] = {}
    applicant_names: dict[str, str] = {}
    for doc in uploaded_docs or []:
        dtype = doc.get("doc_type", "document")
        if doc.get("father_name"):
            father_names[dtype] = str(doc["father_name"]).strip()
        if doc.get("applicant_name"):
            applicant_names[dtype] = str(doc["applicant_name"]).strip()

    penalty = 0
    unique_father = {_normalize_name(v) for v in father_names.values() if _normalize_name(v)}
    if len(unique_father) > 1:
        penalty += 20
        details = ", ".join(f"{k}: '{v}'" for k, v in father_names.items())
        warnings.append(
            _lang_msg(
                lang,
                f"Father's name spelling mismatch detected ({details}). Offices reject applications for spelling differences — get an affidavit or NADRA correction first.",
                f"والد کے نام کے ہجے میں فرق پایا گیا ({details})۔ دفتر جانے سے پہلے بیانِ حلفی یا نادرا تصحیح کروائیں۔",
                f"والد جي نالي جي هجي ۾ فرق مليو آهي ({details}). آفيس وڃڻ کان اڳ حلف نامو يا نادرا تصحيح ڪرايو.",
            )
        )

    unique_app = {_normalize_name(v) for v in applicant_names.values() if _normalize_name(v)}
    if len(unique_app) > 1:
        vals = list(unique_app)
        ratio = difflib.SequenceMatcher(None, vals[0], vals[1]).ratio()
        penalty += 15 if ratio < 0.95 else 10
        details = ", ".join(f"{k}: '{v}'" for k, v in applicant_names.items())
        warnings.append(
            _lang_msg(
                lang,
                f"Applicant name spelling mismatch across documents ({details}).",
                f"درخواست گزار کے نام کے ہجے مختلف دستاویزات میں مختلف ہیں ({details})۔",
                f"درخواست گذار جي نالي جي هجي مختلف دستاويزن ۾ مختلف آهي ({details}).",
            )
        )

    raw_score = int((verified_weight / total_weight) * 100) if total_weight > 0 else 0
    readiness_score = max(0, min(100, raw_score - penalty))

    return {
        "service_type": service_type,
        "service_title": workflow["title"].get(lang, workflow["title"]["en"]),
        "readiness_score": readiness_score,
        "status_label": (
            _lang_msg(lang, "100% Ready - Zero Rejection", "100% تیار - مسترد ہونے کا امکان نہیں", "100% تيار - رد ٿيڻ جو خطرو ناهي")
            if readiness_score >= 90 and not warnings
            else _lang_msg(lang, "Action Needed Before Visit", "دفتر جانے سے پہلے اصلاح ضروری ہے", "آفيس وڃڻ کان اڳ سڌارو ضروري آهي")
        ),
        "checklist": checklist,
        "missing_items": missing_items,
        "warnings": warnings,
        "official_fees_pkr": workflow.get("official_fees_pkr", {}),
        "processing_days": workflow.get("processing_days", {}),
        "language": lang,
    }


def analyze_utility_bill_and_route(
    utility_type: str,
    bill_data: dict[str, Any],
    issue_description: str,
    taluka: str,
) -> dict[str, Any]:
    """Parse electricity (SEPCO/WAPDA) or gas (SSGC) bill details and route to online portal or local office."""
    utype = (utility_type or "sepco").strip().lower()
    is_gas = utype in ("ssgc", "gas", "ssgc_complaint")
    service_type = "ssgc_complaint" if is_gas else "sepco_overbilling"

    bdata = bill_data or {}
    ref_no = bdata.get("reference_number") or bdata.get("customer_number") or "Not provided"
    units = bdata.get("units_consumed")
    billed_amount = bdata.get("amount_pkr")
    previous_avg_units = bdata.get("previous_avg_units")
    tariff = bdata.get("tariff", "A-1a Domestic" if not is_gas else "Domestic Gas")

    anomaly_detected = False
    anomaly_reason = ""
    try:
        if units is not None and previous_avg_units is not None and float(previous_avg_units) > 0:
            if float(units) > float(previous_avg_units) * 1.8:
                anomaly_detected = True
                anomaly_reason = (
                    f"Current units ({units}) are {float(units)/float(previous_avg_units):.1f}x higher "
                    f"than previous average ({previous_avg_units} units) — strong indicator of over-reading or detection bill."
                )
    except (TypeError, ValueError):
        pass

    can_file_online = True
    issue_lower = (issue_description or "").lower()
    requires_physical = any(
        kw in issue_lower
        for kw in ("detection", "theft", "meter burn", "burnt", "new meter", "new connection", "replace", "kharab")
    )

    office = lookup_regional_office("Khairpur Mirs", taluka or "Khairpur", service_type)

    is_new_meter = any(kw in issue_lower for kw in ("new meter", "new connection", "nawa meter", "naya meter"))
    if is_gas:
        steps = [
            f"1. Note your 10-digit SSGC Customer Number ({ref_no}).",
            "2. Call SSGC Helpline 1199 or lodge a ticket on SSGC Customer Portal (https://www.ssgc.com.pk) / Pakistan Citizen Portal.",
            f"3. Save the Complaint Ticket Number. {'If unresolved in 48h, visit ' + office['office_name'] + '.' if requires_physical else 'Most pressure & billing reviews are processed via ticket without visiting HQ.'}",
        ]
        online_portal = "SSGC Helpline 1199 / SSGC Connect App / Pakistan Citizen Portal"
    elif is_new_meter:
        steps = [
            "1. Apply online via SEPCO / PITC Electricity New Connection (ENC) portal (enc.com.pk) with CNIC, property/ownership proof, and neighbour's bill reference.",
            f"2. Print the ENC Application Form & Demand Notice and submit at {office['office_name']} ({office['address']}).",
            "3. Pay the official Demand Notice fee only at the designated bank (NBP/HBL) — never pay extra to middlemen.",
        ]
        online_portal = "PITC Electricity New Connection Portal (https://enc.com.pk)"
    else:
        steps = [
            f"1. Keep your 14-digit SEPCO Reference Number ({ref_no}) and a dated photo of your electricity meter ready.",
            "2. File online via Roshan Pakistan App / PITC / Pakistan Citizen Portal for an instant tracking ID.",
            f"3. {'Visit ' + office['office_name'] + ' (' + office['address'] + ') with bill copy & meter photo for SDO/XEN adjustment.' if requires_physical or anomaly_detected else 'Monitor portal for 5 working days; visit SDO office only if no revision is issued.'}",
        ]
        online_portal = "Roshan Pakistan App / SEPCO Online Complaint Portal / Pakistan Citizen Portal"

    return {
        "utility_type": "SSGC Gas" if is_gas else "SEPCO Electricity",
        "service_type": service_type,
        "reference_number": ref_no,
        "units_consumed": units,
        "billed_amount_pkr": billed_amount,
        "tariff": tariff,
        "anomaly_detected": anomaly_detected,
        "anomaly_reason": anomaly_reason,
        "can_file_online": can_file_online,
        "physical_visit_recommended": requires_physical or anomaly_detected,
        "online_portal": online_portal,
        "office_routing": office,
        "step_by_step_instructions": steps,
    }


def lookup_regional_office(
    district: str,
    taluka: str,
    service_type: str,
) -> dict[str, Any]:
    """Query Firestore regional_offices for Khairpur's 8 talukas & Sukkur HQ routing details."""
    taluka_key = (taluka or "Khairpur").strip().lower()
    aliases = {
        "khairpur mirs": "khairpur",
        "pir jo goth": "kingri",
        "pacca chang": "faiz ganj",
        "choondiko": "nara",
        "ranipur": "sobhodero",
        "thari": "thari mirwah",
    }
    taluka_key = aliases.get(taluka_key, taluka_key)

    office_doc = db.get_office(taluka_key)
    if not office_doc:
        office_doc = db.get_office("khairpur")

    office_svc_map = {
        "new_electricity_meter": "sepco_overbilling",
        "new_gas_meter": "ssgc_complaint",
    }
    lookup_svc = office_svc_map.get(service_type, service_type)
    svc_key = lookup_svc if lookup_svc in office_doc else "domicile_prc"
    svc_info = office_doc.get(svc_key, {})
    workflow = db.get_workflow(service_type) or db.get_workflow(svc_key) or {}

    return {
        "district": office_doc.get("district", district or "Khairpur Mirs"),
        "taluka": office_doc.get("taluka", taluka or "Khairpur"),
        "division": office_doc.get("division", "Sukkur"),
        "service_type": svc_key,
        "handled_locally": svc_info.get("handled_locally", True),
        "hq_visit_needed": svc_info.get("hq_visit_needed", False),
        "office_name": svc_info.get("office_name", "District Facilitation Center"),
        "address": svc_info.get("address", "Khairpur Mirs"),
        "timings": office_doc.get("timings", "Mon–Fri: 9:00 AM – 3:00 PM"),
        "notes": svc_info.get("notes", ""),
        "official_fees_pkr": workflow.get("official_fees_pkr", {}),
    }


def generate_journey_packet(
    case_id: str,
    citizen_profile: dict[str, Any],
    service_type: str,
    audit_result: dict[str, Any],
    office_info: dict[str, Any],
) -> dict[str, Any]:
    """Save the structured case to Firestore and generate the 3-Page Complete Journey Packet."""
    if not case_id or not case_id.strip():
        case_id = f"SAH-KHP-2026-{uuid.uuid4().hex[:4].upper()}"

    profile = citizen_profile or {}
    citizen_name = profile.get("name") or "Respected Citizen"
    taluka = profile.get("taluka") or office_info.get("taluka", "Khairpur")
    district = profile.get("district") or office_info.get("district", "Khairpur Mirs")
    lang = profile.get("language", audit_result.get("language", "en"))
    issue_summary = profile.get("issue_summary", "")

    workflow = db.get_workflow(service_type) or db.get_workflow("domicile_prc")
    service_title = workflow["title"].get(lang, workflow["title"]["en"])
    fees = workflow.get("official_fees_pkr", {})

    # Estimate official fee total
    numeric_fees = [v for v in fees.values() if isinstance(v, (int, float))]
    min_official_fee = min(numeric_fees) if numeric_fees else 0

    readiness_score = int(audit_result.get("readiness_score", 70))

    # Build Page 2 Formal Letter / RTI / Complaint
    if service_type == "rti_request":
        letter_title = "Formal Application Under Sindh Transparency & Right to Information Act 2016"
        recipient = f"The Public Information Officer (PIO), {office_info.get('office_name', 'District Administration Khairpur')}"
        subject = f"Request for Certified Public Information under Section 7 - Taluka {taluka}"
        body = (
            f"Respected Sir/Madam,\n\n"
            f"Under Section 7 of the Sindh Transparency and Right to Information Act, 2016, I, {citizen_name}, "
            f"resident of Taluka {taluka}, District {district}, respectfully request certified copies/information regarding:\n"
            f"{issue_summary or 'Public development funds, school/health facility budget allocation, and utilization details for my Union Council.'}\n\n"
            f"As mandated by law, kindly provide the requested information within 15 working days. "
            f"A copy of my CNIC is attached for correspondence.\n\n"
            f"Sincerely,\n{citizen_name}\nTaluka {taluka}, District {district}"
        )
    elif service_type in ("sepco_overbilling", "ssgc_complaint", "new_electricity_meter", "new_gas_meter"):
        dept = "SSGC" if service_type in ("ssgc_complaint", "new_gas_meter") else "SEPCO"
        is_new_meter = service_type in ("new_electricity_meter", "new_gas_meter") or any(
            kw in issue_summary.lower()
            for kw in ("new meter", "new connection", "new electricity", "new gas", "nawa meter", "naya meter")
        )
        if is_new_meter:
            letter_title = f"Application for New {dept} Meter Connection"
            recipient = f"The Sub-Divisional Officer (SDO) / Regional Manager, {office_info.get('office_name', dept + ' Sub-Division')}"
            subject = f"Issuance of New {dept} Domestic Meter Connection - Taluka {taluka}"
            body = (
                f"Respected Sir/Madam,\n\n"
                f"I, {citizen_name}, resident of Taluka {taluka}, District {district}, respectfully apply for a new "
                f"{dept} domestic meter connection at my residence.\n\n"
                f"Copies of my CNIC, property/residence proof, and neighbour's utility reference bill are attached herewith. "
                f"Kindly process my application and issue the official Demand Notice at the earliest.\n\n"
                f"Sincerely,\n{citizen_name}\nTaluka {taluka}, District {district}"
            )
        else:
            letter_title = f"Formal {dept} Utility Billing / Service Complaint"
            recipient = f"The Officer In-Charge / SDO, {office_info.get('office_name', dept + ' Sub-Division')}"
            subject = f"Urgent Rectification of {dept} Consumer Account - Taluka {taluka}"
            body = (
                f"Respected Sir/Madam,\n\n"
                f"I, {citizen_name}, resident of Taluka {taluka}, District {district}, wish to bring to your urgent attention "
                f"an issue regarding my {dept} utility connection: {issue_summary or 'excessive/erroneous billing compared to actual meter reading.'}\n\n"
                f"Copies of the latest bill and CNIC are attached. Kindly inspect the meter/record and issue a revised bill at the earliest.\n\n"
                f"Sincerely,\n{citizen_name}\nTaluka {taluka}, District {district}"
            )
    elif service_type == "nadra_cnic":
        letter_title = "NADRA CNIC / CRC Facilitation Summary & Verification Request"
        recipient = f"The In-Charge, {office_info.get('office_name', 'NADRA Registration Center')}"
        subject = f"Request for Smooth Processing of NADRA Application - Taluka {taluka}"
        body = (
            f"Respected Sir/Madam,\n\n"
            f"I, {citizen_name}, resident of Taluka {taluka}, District {district}, am submitting my documents for "
            f"{issue_summary or 'Smart CNIC / B-Form processing'}. All original documents and attested copies have been pre-verified.\n\n"
            f"Kindly process my application as per standard NADRA policy.\n\n"
            f"Sincerely,\n{citizen_name}\nTaluka {taluka}, District {district}"
        )
    else:
        letter_title = "Application for Issuance of Domicile & PRC (Form-C)"
        recipient = f"The Deputy Commissioner / Assistant Commissioner, {district}"
        subject = f"Issuance of Domicile & Permanent Residence Certificate - Taluka {taluka}"
        body = (
            f"Respected Sir/Madam,\n\n"
            f"I, {citizen_name}, permanent resident of Taluka {taluka}, District {district}, respectfully request the issuance "
            f"of my Domicile Certificate and PRC (Form-C).\n\n"
            f"My CNIC/B-Form, Father's CNIC, Birth Certificate, residence proof, and official Treasury Challan are attached.\n\n"
            f"Sincerely,\n{citizen_name}\nTaluka {taluka}, District {district}"
        )

    if lang == "ur":
        whatsapp_summary = (
            f"*سہولت AI شہری پیکٹ ({case_id})*\n"
            f"شہری: {citizen_name} ({taluka}، {district})\n"
            f"خدمت: {service_title}\n"
            f"تیاری اسکور: {readiness_score}%\n"
            f"سرکاری فیس: PKR {min_official_fee}\n"
            f"دفتر: {office_info.get('office_name', 'مقامی دفتر')} | {office_info.get('timings', '')}\n"
            f"ضلعی ہیڈ کوارٹر جانا ضروری ہے؟: {'جی ہاں' if office_info.get('hq_visit_needed') else 'نہیں (تعلقہ سطح پر حل)'}"
        )
    elif lang == "sd":
        whatsapp_summary = (
            f"*سهولت AI شهري پيڪيٽ ({case_id})*\n"
            f"شهري: {citizen_name} ({taluka}، {district})\n"
            f"خدمت: {service_title}\n"
            f"تياري اسڪور: {readiness_score}%\n"
            f"سرڪاري فيس: PKR {min_official_fee}\n"
            f"آفيس: {office_info.get('office_name', 'مقامي آفيس')} | {office_info.get('timings', '')}\n"
            f"ضلعي هيڊ ڪوارٽر وڃڻو پوندو؟: {'ها' if office_info.get('hq_visit_needed') else 'نه (تعلقي آفيس ۾ حل)'}"
        )
    else:
        whatsapp_summary = (
            f"*SahulatAI Civic Packet ({case_id})*\n"
            f"Citizen: {citizen_name} ({taluka}, {district})\n"
            f"Service: {service_title}\n"
            f"Readiness Score: {readiness_score}%\n"
            f"Official Fee: PKR {min_official_fee} (Note: {fees.get('note', 'Pay only official challan')})\n"
            f"Office: {office_info.get('office_name', 'Local Office')} | {office_info.get('timings', '')}\n"
            f"HQ Visit Needed: {'Yes' if office_info.get('hq_visit_needed') else 'No (Handled Locally)'}"
        )

    packet = {
        "page1_checklist": {
            "readiness_score": readiness_score,
            "status_label": audit_result.get("status_label", "Prepared"),
            "official_fee_total_pkr": min_official_fee,
            "fee_details": fees,
            "items": audit_result.get("checklist", []),
            "missing_items": audit_result.get("missing_items", []),
            "warnings": audit_result.get("warnings", []),
        },
        "page2_letter": {
            "title": letter_title,
            "recipient": recipient,
            "subject": subject,
            "body": body,
        },
        "page3_routing": {
            "office_name": office_info.get("office_name", ""),
            "address": office_info.get("address", ""),
            "timings": office_info.get("timings", ""),
            "handled_locally": office_info.get("handled_locally", True),
            "hq_visit_needed": office_info.get("hq_visit_needed", False),
            "notes": office_info.get("notes", ""),
            "whatsapp_summary": whatsapp_summary,
        },
    }

    case_record = {
        "case_id": case_id,
        "citizen_name": citizen_name,
        "taluka": taluka,
        "district": district,
        "service_type": service_type,
        "service_title": service_title,
        "readiness_score": readiness_score,
        "status": "Prepared",
        "language": lang,
        "created_at": datetime.now(timezone.utc).isoformat(),
        "summary": issue_summary or f"{service_title} packet for {taluka}",
        "packet": packet,
    }
    db.save_application(case_id, case_record)
    return case_record
