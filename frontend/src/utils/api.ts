import {
  AgentInteractResponse,
  CaseRecord,
  CaseStatus,
  Language,
  RegionalOfficeLocation,
  UserProfile,
} from '../types/sahulat';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';

export async function interactWithAgent(params: {
  message: string;
  language: Language;
  taluka: string;
  district?: string;
  citizenName: string;
  audioBlob?: Blob | null;
  files?: File[];
}): Promise<AgentInteractResponse> {
  const form = new FormData();
  form.append('message', params.message);
  form.append('language', params.language);
  form.append('taluka', params.taluka);
  form.append('district', params.district || 'Khairpur Mirs');
  form.append('citizen_name', params.citizenName || 'Citizen');

  if (params.audioBlob) {
    form.append('audio', params.audioBlob, 'voice-input.webm');
  }
  for (const file of params.files || []) {
    form.append('documents', file);
  }

  const res = await fetch(`${API_BASE}/api/agent/interact`, {
    method: 'POST',
    body: form,
  });
  if (!res.ok) {
    const errText = await res.text();
    throw new Error(errText || `Request failed with ${res.status}`);
  }
  return res.json();
}

export async function fetchCases(): Promise<CaseRecord[]> {
  const res = await fetch(`${API_BASE}/api/cases`);
  if (!res.ok) throw new Error('Failed to load cases');
  const data = await res.json();
  return data.cases || [];
}

export async function updateCaseStatus(caseId: string, status: CaseStatus): Promise<CaseRecord> {
  const res = await fetch(`${API_BASE}/api/cases/${encodeURIComponent(caseId)}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ status }),
  });
  if (!res.ok) throw new Error('Failed to update status');
  return res.json();
}

export async function fetchOffices(): Promise<RegionalOfficeLocation[]> {
  const res = await fetch(`${API_BASE}/api/offices`);
  if (!res.ok) throw new Error('Failed to load regional offices');
  const data = await res.json();
  return data.offices || [];
}

export async function signupUser(payload: {
  name: string;
  phone: string;
  taluka: string;
  language: Language;
  password: string;
}): Promise<UserProfile> {
  const res = await fetch(`${API_BASE}/api/auth/signup`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Sign up failed');
  }
  const data = await res.json();
  return data.user;
}

export async function loginUser(payload: {
  phone: string;
  password: string;
}): Promise<UserProfile> {
  const res = await fetch(`${API_BASE}/api/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(payload),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.detail || 'Login failed');
  }
  const data = await res.json();
  return data.user;
}
