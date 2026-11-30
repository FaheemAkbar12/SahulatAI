import React from 'react';
import { Download, Eye, MapPin, RefreshCw } from 'lucide-react';
import { CaseRecord, CaseStatus, Language } from '../types/sahulat';
import { UI_COPY } from '../data/i18n';
import { downloadJourneyPacketPdf } from '../utils/pdfGenerator';

interface CaseTrackerTabProps {
  language: Language;
  cases: CaseRecord[];
  onRefresh: () => void;
  onStatusChange: (caseId: string, status: CaseStatus) => Promise<void>;
  onOpenPacket: (record: CaseRecord) => void;
}

const STATUS_OPTIONS: CaseStatus[] = ['Prepared', 'Submitted', 'Follow-Up Needed'];

export const CaseTrackerTab: React.FC<CaseTrackerTabProps> = ({
  language,
  cases,
  onRefresh,
  onStatusChange,
  onOpenPacket,
}) => {
  const copy = UI_COPY[language];

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200 overflow-hidden">
      <div className="px-5 py-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3 bg-slate-50">
        <div>
          <h2 className="text-base font-extrabold text-slate-900">{copy.trackerTitle}</h2>
          <p className="text-xs text-slate-600 mt-0.5">{copy.trackerSub}</p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-50 text-xs font-bold text-slate-700"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          Refresh
        </button>
      </div>

      <div className="divide-y divide-slate-200">
        {cases.length === 0 ? (
          <div className="p-8 text-center text-sm text-slate-500">
            No saved cases yet. Use the Command Center to audit and generate your first Journey Packet.
          </div>
        ) : (
          cases.map((c) => (
            <div
              key={c.case_id}
              className="p-4 sm:px-5 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3 hover:bg-slate-50/70 transition"
            >
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-xs font-mono font-bold px-2 py-0.5 rounded bg-civicBlue-50 text-civicBlue-900 border border-blue-200">
                    {c.case_id}
                  </span>
                  <span className="text-sm font-bold text-slate-900">{c.service_title}</span>
                  <span className="text-xs font-bold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    {c.readiness_score}% Ready
                  </span>
                </div>
                <div className="text-xs text-slate-600 flex flex-wrap items-center gap-3">
                  <span>Citizen: <strong>{c.citizen_name}</strong></span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-slate-400" />
                    {c.taluka}, {c.district}
                  </span>
                </div>
                <p className="text-xs text-slate-500">{c.summary}</p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <select
                  value={c.status}
                  onChange={(e) => onStatusChange(c.case_id, e.target.value as CaseStatus)}
                  className="text-xs font-bold px-2.5 py-1.5 rounded-lg border border-slate-300 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                >
                  {STATUS_OPTIONS.map((st) => (
                    <option key={st} value={st}>
                      {st}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={() => onOpenPacket(c)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-300 bg-white hover:bg-slate-100 text-xs font-bold text-slate-700"
                >
                  <Eye className="w-3.5 h-3.5" />
                  Preview
                </button>
                <button
                  type="button"
                  onClick={() => downloadJourneyPacketPdf(c)}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold"
                >
                  <Download className="w-3.5 h-3.5" />
                  PDF
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};
