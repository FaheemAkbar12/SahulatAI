import React from 'react';
import {
  Activity,
  CheckCircle2,
  AlertTriangle,
  Clock,
  Cpu,
  FileCheck2,
  ArrowRight,
  Loader2,
} from 'lucide-react';
import { CaseRecord, Language, ToolTraceStep } from '../types/sahulat';
import { UI_COPY } from '../data/i18n';

interface ToolTracePanelProps {
  language: Language;
  toolTrace: ToolTraceStep[];
  readinessScore: number | null;
  latestCase: CaseRecord | null;
  agentMode: string | null;
  isLoading: boolean;
  onOpenPacket: (record: CaseRecord) => void;
}

export const ToolTracePanel: React.FC<ToolTracePanelProps> = ({
  language,
  toolTrace,
  readinessScore,
  latestCase,
  agentMode,
  isLoading,
  onOpenPacket,
}) => {
  const copy = UI_COPY[language];

  const scoreColor =
    readinessScore === null
      ? 'text-slate-400'
      : readinessScore >= 85
      ? 'text-emerald-700 bg-emerald-50 border-emerald-200'
      : readinessScore >= 60
      ? 'text-amber-700 bg-amber-50 border-amber-200'
      : 'text-red-700 bg-red-50 border-red-200';

  const ringStroke =
    readinessScore === null
      ? '#cbd5e1'
      : readinessScore >= 85
      ? '#059669'
      : readinessScore >= 60
      ? '#d97706'
      : '#dc2626';

  const radius = 24;
  const circumference = 2 * Math.PI * radius;
  const dashOffset =
    readinessScore === null
      ? circumference
      : circumference - (readinessScore / 100) * circumference;

  return (
    <aside className="bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden">
      <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Activity className="w-4 h-4 text-emerald-600" />
          <h2 className="text-sm font-extrabold text-slate-900">{copy.traceTitle}</h2>
        </div>
        <div className="flex items-center gap-2">
          {agentMode && (
            <span className="text-[10px] font-mono px-2 py-0.5 rounded-full bg-white border border-slate-200 text-slate-600">
              {agentMode === 'deterministic_local_tools' ? 'Local Tools' : agentMode}
            </span>
          )}
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            Active Multi-Agent Workflow
          </span>
        </div>
      </div>

      {/* Animated Circular Readiness Score Banner */}
      {readinessScore !== null && (
        <div
          className={`m-4 mb-0 p-3.5 rounded-xl border flex items-center justify-between gap-3 animate-fade-slide-up ${scoreColor}`}
        >
          <div className="flex items-center gap-3">
            <div className="relative w-14 h-14 flex items-center justify-center shrink-0">
              <svg className="w-14 h-14 -rotate-90" viewBox="0 0 60 60">
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  stroke="#e2e8f0"
                  strokeWidth="5"
                  fill="none"
                />
                <circle
                  cx="30"
                  cy="30"
                  r={radius}
                  stroke={ringStroke}
                  strokeWidth="5"
                  strokeLinecap="round"
                  fill="none"
                  strokeDasharray={circumference}
                  strokeDashoffset={dashOffset}
                  className="transition-all duration-700 ease-out"
                />
              </svg>
              <span className="absolute text-xs font-extrabold">{readinessScore}%</span>
            </div>
            <div>
              <div className="text-[11px] font-bold uppercase tracking-wider opacity-80">
                {copy.readinessTitle}
              </div>
              <div className="text-sm font-extrabold">
                {readinessScore >= 85 ? 'Zero-Rejection Ready' : 'Review Checklist'}
              </div>
            </div>
          </div>

          {latestCase && (
            <button
              type="button"
              onClick={() => onOpenPacket(latestCase)}
              className="px-3 py-2 rounded-lg bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold flex items-center gap-1.5 shadow-xs transition hover:scale-[1.02]"
            >
              <FileCheck2 className="w-4 h-4" />
              <span>3-Page Packet</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      )}

      {/* Tool Steps Timeline */}
      <div className="p-4 flex-1 overflow-y-auto space-y-3">
        {isLoading && (
          <div className="space-y-2.5 animate-pulse">
            {[
              'Extracting multimodal voice & document fields...',
              'Auditing against Khairpur & Sindh civic rules...',
              'Generating 3-Page Complete Journey Packet...',
            ].map((label, i) => (
              <div
                key={i}
                className="border border-emerald-200 bg-emerald-50/70 rounded-xl p-3 flex items-center gap-2.5 text-xs font-semibold text-emerald-800"
              >
                <Loader2 className="w-4 h-4 animate-spin text-emerald-600 shrink-0" />
                <span>{label}</span>
              </div>
            ))}
          </div>
        )}

        {!isLoading && toolTrace.length === 0 ? (
          <div className="text-center py-12 px-4 text-slate-500 text-xs leading-relaxed">
            <Cpu className="w-8 h-8 mx-auto mb-2.5 text-slate-300 animate-pulse" />
            {copy.traceEmpty}
          </div>
        ) : (
          !isLoading &&
          toolTrace.map((step) => (
            <div
              key={`${step.step}-${step.tool}`}
              className="border border-slate-200 rounded-xl p-3.5 bg-white hover:border-emerald-200 hover:shadow-xs transition animate-fade-slide-up"
            >
              <div className="flex items-start justify-between gap-2">
                <div className="flex items-center gap-2">
                  {step.status === 'completed' ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  )}
                  <span className="text-xs font-bold text-slate-900">
                    {step.step}. {step.label}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                      step.status === 'completed'
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {step.status === 'completed' ? 'Completed' : 'Failed'}
                  </span>
                  <span className="inline-flex items-center gap-1 text-[10px] text-slate-400 font-mono">
                    <Clock className="w-3 h-3" />
                    {step.duration_ms}ms
                  </span>
                </div>
              </div>

              <div className="mt-1.5 text-[11px] font-mono text-emerald-700 bg-emerald-50/70 px-2 py-0.5 rounded w-fit">
                {step.tool}()
              </div>
              <p className="mt-1.5 text-xs text-slate-600 font-medium leading-relaxed">
                {step.result_summary}
              </p>
            </div>
          ))
        )}
      </div>
    </aside>
  );
};
