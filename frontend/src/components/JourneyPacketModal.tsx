import React, { useState } from 'react';
import {
  X,
  Download,
  Copy,
  Check,
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MapPin,
  FileText,
  ClipboardCheck,
} from 'lucide-react';
import { CaseRecord } from '../types/sahulat';
import { downloadJourneyPacketPdf } from '../utils/pdfGenerator';

interface JourneyPacketModalProps {
  record: CaseRecord | null;
  onClose: () => void;
}

export const JourneyPacketModal: React.FC<JourneyPacketModalProps> = ({ record, onClose }) => {
  const [activePage, setActivePage] = useState<1 | 2 | 3>(1);
  const [copied, setCopied] = useState(false);

  if (!record) return null;
  const { page1_checklist, page2_letter, page3_routing } = record.packet;

  const handleCopyWhatsApp = async () => {
    try {
      await navigator.clipboard.writeText(page3_routing.whatsapp_summary);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      alert('Could not copy to clipboard.');
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-slate-900/65 backdrop-blur-xs flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] flex flex-col overflow-hidden border border-slate-200">
        {/* Modal Header */}
        <div className="bg-gradient-to-r from-emeraldCivic-900 to-civicBlue-900 text-white px-5 py-4 flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-emerald-300">{record.case_id}</div>
            <h3 className="text-base sm:text-lg font-extrabold">{record.service_title}</h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* 3-Page Tabs */}
        <div className="bg-slate-100 px-5 py-2.5 border-b border-slate-200 flex flex-wrap gap-2">
          {(
            [
              { num: 1 as const, label: 'Page 1: Readiness & Checklist', icon: ClipboardCheck },
              { num: 2 as const, label: 'Page 2: Formal Letter / RTI', icon: FileText },
              { num: 3 as const, label: 'Page 3: Office Routing & Card', icon: MapPin },
            ]
          ).map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.num}
                type="button"
                onClick={() => setActivePage(tab.num)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                  activePage === tab.num
                    ? 'bg-emerald-700 text-white shadow-xs'
                    : 'bg-white text-slate-700 border border-slate-200 hover:bg-slate-50'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                {tab.label}
              </button>
            );
          })}
        </div>

        {/* Page Content */}
        <div className="p-5 overflow-y-auto flex-1 space-y-4">
          {activePage === 1 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex flex-wrap items-center justify-between gap-3">
                <div>
                  <div className="text-xs font-bold uppercase text-emerald-800">
                    Zero-Rejection Readiness Score
                  </div>
                  <div className="text-2xl font-extrabold text-emerald-900">
                    {page1_checklist.readiness_score}% — {page1_checklist.status_label}
                  </div>
                </div>
                <div className="text-right">
                  <div className="text-xs text-slate-600">Official Govt Fee</div>
                  <div className="text-lg font-extrabold text-civicBlue-900">
                    PKR {page1_checklist.official_fee_total_pkr}
                  </div>
                </div>
              </div>

              {page1_checklist.warnings.length > 0 && (
                <div className="p-3.5 rounded-xl bg-amber-50 border border-amber-200 space-y-1.5">
                  <div className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                    <AlertTriangle className="w-4 h-4 text-amber-600" />
                    Warnings & Discrepancies Detected
                  </div>
                  {page1_checklist.warnings.map((w, i) => (
                    <p key={i} className="text-xs text-amber-800">
                      • {w}
                    </p>
                  ))}
                </div>
              )}

              <div className="space-y-2">
                <h4 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Document Checklist
                </h4>
                {page1_checklist.items.map((item, idx) => (
                  <div
                    key={idx}
                    className="flex items-start justify-between gap-3 p-3 rounded-xl border border-slate-200 bg-slate-50/50"
                  >
                    <div className="flex items-start gap-2.5">
                      {item.status === 'verified' ? (
                        <CheckCircle2 className="w-4 h-4 text-emerald-600 mt-0.5 shrink-0" />
                      ) : item.status === 'warning' ? (
                        <AlertTriangle className="w-4 h-4 text-amber-600 mt-0.5 shrink-0" />
                      ) : (
                        <XCircle className="w-4 h-4 text-red-500 mt-0.5 shrink-0" />
                      )}
                      <div>
                        <div className="text-sm font-bold text-slate-800">{item.name}</div>
                        <div className="text-xs text-slate-600">{item.note}</div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activePage === 2 && (
            <div className="border border-slate-200 rounded-xl p-5 bg-slate-50/40 space-y-3 font-serif">
              <h4 className="text-base font-bold text-slate-900">{page2_letter.title}</h4>
              <div className="text-xs text-slate-700">
                <span className="font-bold">To:</span> {page2_letter.recipient}
              </div>
              <div className="text-xs text-slate-700">
                <span className="font-bold">Subject:</span> {page2_letter.subject}
              </div>
              <hr className="border-slate-200" />
              <div className="text-sm text-slate-800 whitespace-pre-wrap leading-relaxed">
                {page2_letter.body}
              </div>
            </div>
          )}

          {activePage === 3 && (
            <div className="space-y-4">
              <div className="p-4 rounded-xl border border-slate-200 bg-slate-50 space-y-2 text-sm">
                <div>
                  <span className="font-bold text-slate-700">Target Office: </span>
                  <span className="text-slate-900">{page3_routing.office_name}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Address: </span>
                  <span className="text-slate-900">{page3_routing.address}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-700">Timings: </span>
                  <span className="text-slate-900">{page3_routing.timings}</span>
                </div>
                <div>
                  <span className="font-bold text-slate-700">District HQ Visit: </span>
                  <span
                    className={`font-bold ${
                      page3_routing.hq_visit_needed ? 'text-amber-700' : 'text-emerald-700'
                    }`}
                  >
                    {page3_routing.hq_visit_needed
                      ? 'Required (Complete local Taluka verification first)'
                      : 'Not Needed — Handled Locally at Taluka'}
                  </span>
                </div>
                {page3_routing.notes && (
                  <p className="text-xs text-slate-600 pt-1">{page3_routing.notes}</p>
                )}
              </div>

              <div className="p-4 rounded-xl bg-civicBlue-50 border border-blue-200">
                <div className="text-xs font-bold text-civicBlue-900 mb-2">
                  Offline WhatsApp Summary Card
                </div>
                <pre className="text-xs text-slate-800 whitespace-pre-wrap font-sans leading-relaxed">
                  {page3_routing.whatsapp_summary}
                </pre>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="px-5 py-3.5 bg-slate-50 border-t border-slate-200 flex flex-wrap items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={handleCopyWhatsApp}
            className="px-4 py-2 rounded-xl border border-civicBlue-700 text-civicBlue-900 bg-white hover:bg-civicBlue-50 font-bold text-xs flex items-center gap-1.5 transition"
          >
            {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4" />}
            <span>{copied ? 'Copied Summary!' : 'Copy WhatsApp Summary Card'}</span>
          </button>
          <button
            type="button"
            onClick={() => downloadJourneyPacketPdf(record)}
            className="px-4 py-2 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white font-bold text-xs flex items-center gap-1.5 shadow-sm transition"
          >
            <Download className="w-4 h-4" />
            <span>Download Complete PDF Packet</span>
          </button>
        </div>
      </div>
    </div>
  );
};
