export type Language = 'en' | 'ur' | 'sd';

export type CaseStatus = 'Prepared' | 'Submitted' | 'Follow-Up Needed';

export interface ToolTraceStep {
  step: number;
  tool: string;
  label: string;
  status: 'completed' | 'failed';
  duration_ms: number;
  args: Record<string, unknown>;
  result_summary: string;
}

export interface ChecklistItem {
  doc_type?: string;
  name: string;
  status: 'verified' | 'missing' | 'warning';
  original_required?: boolean;
  photocopies?: number;
  note: string;
}

export interface JourneyPacket {
  page1_checklist: {
    readiness_score: number;
    status_label: string;
    official_fee_total_pkr: number;
    fee_details?: Record<string, unknown>;
    items: ChecklistItem[];
    missing_items?: string[];
    warnings: string[];
  };
  page2_letter: {
    title: string;
    recipient: string;
    subject: string;
    body: string;
  };
  page3_routing: {
    office_name: string;
    address: string;
    timings: string;
    handled_locally?: boolean;
    hq_visit_needed: boolean;
    notes?: string;
    whatsapp_summary: string;
  };
}

export interface CaseRecord {
  case_id: string;
  citizen_name: string;
  taluka: string;
  district: string;
  service_type: string;
  service_title: string;
  readiness_score: number;
  status: CaseStatus;
  language: Language;
  created_at: string;
  summary: string;
  packet: JourneyPacket;
}

export interface AgentInteractResponse {
  reply: string;
  language: Language;
  service_type: string;
  readiness_score: number | null;
  tool_trace: ToolTraceStep[];
  case_record: CaseRecord | null;
  mode: string;
}

export interface UserProfile {
  name: string;
  phone: string;
  taluka: string;
  district: string;
  language: Language;
}

export interface OfficeServiceDetail {
  handled_locally: boolean;
  office_name: string;
  address: string;
  hq_visit_needed: boolean;
  notes: string;
}

export interface RegionalOfficeLocation {
  taluka: string;
  district: string;
  division: string;
  lat: number;
  lng: number;
  is_district_hq: boolean;
  timings: string;
  nadra_cnic: OfficeServiceDetail;
  domicile_prc: OfficeServiceDetail;
  sepco_overbilling: OfficeServiceDetail;
  ssgc_complaint: OfficeServiceDetail;
  rti_request: OfficeServiceDetail;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  attachments?: string[];
  hasAudio?: boolean;
  readinessScore?: number | null;
  caseRecord?: CaseRecord | null;
  timestamp: string;
}
