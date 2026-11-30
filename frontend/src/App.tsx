import React, { useEffect, useState } from 'react';
import { HeaderBar } from './components/HeaderBar';
import { IntakeWorkspace } from './components/IntakeWorkspace';
import { ToolTracePanel } from './components/ToolTracePanel';
import { JourneyPacketModal } from './components/JourneyPacketModal';
import { CaseTrackerTab } from './components/CaseTrackerTab';
import { LandingPage } from './components/LandingPage';
import { OfficeMapTab } from './components/OfficeMapTab';
import {
  CaseRecord,
  CaseStatus,
  ChatMessage,
  Language,
  RegionalOfficeLocation,
  ToolTraceStep,
  UserProfile,
} from './types/sahulat';
import { fetchCases, fetchOffices, interactWithAgent, updateCaseStatus } from './utils/api';
import { speakText, stopSpeaking, subscribeSpeaking } from './utils/speech';

const STORAGE_KEY = 'sahulat_user_profile';

export function App() {
  const [user, setUser] = useState<UserProfile | null>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      return saved ? (JSON.parse(saved) as UserProfile) : null;
    } catch {
      return null;
    }
  });

  const [language, setLanguage] = useState<Language>(user?.language || 'en');
  const [ttsEnabled, setTtsEnabled] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeTab, setActiveTab] = useState<'command' | 'tracker' | 'map'>('command');

  const [citizenName, setCitizenName] = useState(user?.name || '');
  const [taluka, setTaluka] = useState(user?.taluka || 'Khairpur');

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [toolTrace, setToolTrace] = useState<ToolTraceStep[]>([]);
  const [readinessScore, setReadinessScore] = useState<number | null>(null);
  const [latestCase, setLatestCase] = useState<CaseRecord | null>(null);
  const [agentMode, setAgentMode] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const [cases, setCases] = useState<CaseRecord[]>([]);
  const [offices, setOffices] = useState<RegionalOfficeLocation[]>([]);
  const [modalCase, setModalCase] = useState<CaseRecord | null>(null);

  const loadCases = async () => {
    try {
      const list = await fetchCases();
      setCases(list);
    } catch {
      // Backend may still be starting
    }
  };

  const loadOffices = async () => {
    try {
      const list = await fetchOffices();
      setOffices(list);
    } catch {
      // Backend may still be starting
    }
  };

  useEffect(() => {
    if (user) {
      loadCases();
      loadOffices();
    }
    return subscribeSpeaking(setIsSpeaking);
  }, [user]);

  const handleAuthenticated = (profile: UserProfile) => {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(profile));
    setUser(profile);
    setCitizenName(profile.name);
    setTaluka(profile.taluka);
    setLanguage(profile.language || 'en');
  };

  const handleLogout = () => {
    stopSpeaking();
    localStorage.removeItem(STORAGE_KEY);
    setUser(null);
    setMessages([]);
    setToolTrace([]);
    setReadinessScore(null);
    setLatestCase(null);
    setActiveTab('command');
  };

  const handleToggleTts = () => {
    if (ttsEnabled) stopSpeaking();
    setTtsEnabled((prev) => !prev);
  };

  const handleSubmitRequest = async (payload: {
    message: string;
    audioBlob?: Blob | null;
    files: File[];
  }) => {
    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: 'user',
      text: payload.message,
      attachments: payload.files.map((f) => f.name),
      hasAudio: Boolean(payload.audioBlob),
      timestamp: new Date().toISOString(),
    };
    setMessages((prev) => [...prev, userMsg]);
    setIsLoading(true);

    try {
      const res = await interactWithAgent({
        message: payload.message,
        language,
        taluka,
        district: taluka === 'Sukkur' ? 'Sukkur' : 'Khairpur Mirs',
        citizenName: citizenName || user?.name || 'Citizen',
        audioBlob: payload.audioBlob,
        files: payload.files,
      });

      setToolTrace(res.tool_trace || []);
      setReadinessScore(res.readiness_score);
      setLatestCase(res.case_record);
      setAgentMode(res.mode);

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: 'assistant',
        text: res.reply,
        readinessScore: res.readiness_score,
        caseRecord: res.case_record,
        timestamp: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, botMsg]);

      if (ttsEnabled) {
        speakText(res.reply, res.language || language);
      }
      await loadCases();
    } catch (err) {
      const errText = err instanceof Error ? err.message : 'Unable to reach SahulatAI backend.';
      setMessages((prev) => [
        ...prev,
        {
          id: `e-${Date.now()}`,
          role: 'assistant',
          text: `Error: ${errText}`,
          timestamp: new Date().toISOString(),
        },
      ]);
    } finally {
      setIsLoading(false);
    }
  };

  const handleStatusChange = async (caseId: string, status: CaseStatus) => {
    const updated = await updateCaseStatus(caseId, status);
    setCases((prev) => prev.map((c) => (c.case_id === caseId ? updated : c)));
  };

  if (!user) {
    return (
      <LandingPage
        language={language}
        onLanguageChange={setLanguage}
        onAuthenticated={handleAuthenticated}
      />
    );
  }

  return (
    <div className="min-h-screen flex flex-col bg-slate-50">
      <HeaderBar
        language={language}
        onLanguageChange={setLanguage}
        ttsEnabled={ttsEnabled}
        onToggleTts={handleToggleTts}
        isSpeaking={isSpeaking}
        activeTab={activeTab}
        onTabChange={setActiveTab}
        caseCount={cases.length}
        userName={user.name}
        onLogout={handleLogout}
      />

      {/* Clean Civic Status Strip */}
      <div className="bg-emerald-50/70 border-b border-emerald-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-1.5 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-2 font-semibold text-emerald-900">
            <span className="inline-flex h-2 w-2 rounded-full bg-emerald-500 animate-pulse" />
            <span>Khairpur Mirs (8 Talukas) &amp; Sukkur Division HQ — AI Agents Online</span>
          </div>
          <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
            <span className="px-2.5 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200">
              NADRA &amp; Domicile
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200">
              SEPCO &amp; SSGC
            </span>
            <span className="px-2.5 py-0.5 rounded-full bg-white text-emerald-800 border border-emerald-200">
              Sindh RTI 2016
            </span>
          </div>
        </div>
      </div>

      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-5">
        {activeTab === 'command' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
            <div className="lg:col-span-7 flex flex-col">
              <IntakeWorkspace
                language={language}
                citizenName={citizenName}
                onCitizenNameChange={setCitizenName}
                taluka={taluka}
                onTalukaChange={setTaluka}
                messages={messages}
                isLoading={isLoading}
                onSubmitRequest={handleSubmitRequest}
                onOpenPacket={(rec) => setModalCase(rec)}
              />
            </div>
            <div className="lg:col-span-5 flex flex-col">
              <ToolTracePanel
                language={language}
                toolTrace={toolTrace}
                readinessScore={readinessScore}
                latestCase={latestCase}
                agentMode={agentMode}
                isLoading={isLoading}
                onOpenPacket={(rec) => setModalCase(rec)}
              />
            </div>
          </div>
        )}

        {activeTab === 'tracker' && (
          <CaseTrackerTab
            language={language}
            cases={cases}
            onRefresh={loadCases}
            onStatusChange={handleStatusChange}
            onOpenPacket={(rec) => setModalCase(rec)}
          />
        )}

        {activeTab === 'map' && (
          <OfficeMapTab offices={offices} selectedTaluka={taluka} />
        )}
      </main>

      <JourneyPacketModal record={modalCase} onClose={() => setModalCase(null)} />
    </div>
  );
}

export default App;
