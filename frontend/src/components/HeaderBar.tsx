import React from 'react';
import {
  Volume2,
  VolumeX,
  LayoutDashboard,
  FolderKanban,
  Square,
  MapPin,
  LogOut,
  User,
} from 'lucide-react';
import { Language } from '../types/sahulat';
import { UI_COPY } from '../data/i18n';
import { stopSpeaking } from '../utils/speech';

interface HeaderBarProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  ttsEnabled: boolean;
  onToggleTts: () => void;
  isSpeaking: boolean;
  activeTab: 'command' | 'tracker' | 'map';
  onTabChange: (tab: 'command' | 'tracker' | 'map') => void;
  caseCount: number;
  userName?: string;
  onLogout?: () => void;
}

export const HeaderBar: React.FC<HeaderBarProps> = ({
  language,
  onLanguageChange,
  ttsEnabled,
  onToggleTts,
  isSpeaking,
  activeTab,
  onTabChange,
  caseCount,
  userName,
  onLogout,
}) => {
  const copy = UI_COPY[language];

  return (
    <header className="bg-white border-b border-slate-200 sticky top-0 z-30 shadow-2xs">
      {/* Subtle Pakistan Flag Top Accent Line */}
      <div className="h-1 w-full bg-gradient-to-r from-white via-[#01411C] to-emerald-500" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-3">
        {/* Left: Brand + Status Pill */}
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#01411C] flex items-center justify-center shadow-sm shrink-0 animate-crescent-float">
            <svg viewBox="0 0 64 64" className="w-6 h-6" aria-label="Pakistan Crescent and Star">
              <path d="M36 12a20 20 0 1 0 16.5 31.3A16 16 0 1 1 36 12z" fill="#FFFFFF" />
              <polygon
                points="44,18 46.2,24.2 52.8,24.4 47.6,28.4 49.4,34.7 44,31 38.6,34.7 40.4,28.4 35.2,24.4 41.8,24.2"
                fill="#FFFFFF"
              />
            </svg>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-lg font-extrabold tracking-tight text-slate-900">
                {copy.appName}
              </h1>
              <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                DevFest Buildathon 2026 • AI Agent Platform
              </span>
            </div>
            <p className="text-[11px] text-slate-500 font-medium">{copy.tagline}</p>
          </div>
        </div>

        {/* Right: Tabs, Language Segmented Pill, Speaking Equalizer, TTS, Profile */}
        <div className="flex flex-wrap items-center gap-2">
          <nav className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
            <button
              type="button"
              onClick={() => onTabChange('command')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'command'
                  ? 'bg-white text-[#01411C] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <LayoutDashboard className="w-3.5 h-3.5" />
              <span>{copy.tabCommand}</span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange('tracker')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'tracker'
                  ? 'bg-white text-[#01411C] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <FolderKanban className="w-3.5 h-3.5" />
              <span>{copy.tabTracker}</span>
              <span className="ml-0.5 px-1.5 py-0.2 rounded-full text-[10px] bg-emerald-600 text-white">
                {caseCount}
              </span>
            </button>
            <button
              type="button"
              onClick={() => onTabChange('map')}
              className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition ${
                activeTab === 'map'
                  ? 'bg-white text-[#01411C] shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              <MapPin className="w-3.5 h-3.5" />
              <span>Office Map</span>
            </button>
          </nav>

          {/* Language Segmented Control */}
          <div
            className="flex bg-slate-100 p-1 rounded-xl border border-slate-200"
            role="group"
            aria-label="Language Selector"
          >
            {(
              [
                { code: 'sd', label: 'سنڌي' },
                { code: 'ur', label: 'اردو' },
                { code: 'en', label: 'English' },
              ] as const
            ).map((item) => (
              <button
                key={item.code}
                type="button"
                onClick={() => onLanguageChange(item.code)}
                className={`px-2.5 py-1 rounded-lg text-xs font-bold transition ${
                  language === item.code
                    ? 'bg-emerald-600 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          {isSpeaking && (
            <button
              type="button"
              onClick={stopSpeaking}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-bold animate-fade-slide-up hover:bg-red-50 hover:text-red-700 transition"
              title="Click to stop voice playback"
            >
              <span className="flex items-end gap-0.5 h-3.5">
                <span className="w-0.5 h-3 bg-emerald-600 rounded-full animate-sound-bar" />
                <span className="w-0.5 h-3.5 bg-emerald-500 rounded-full animate-sound-bar [animation-delay:0.15s]" />
                <span className="w-0.5 h-2.5 bg-emerald-600 rounded-full animate-sound-bar [animation-delay:0.3s]" />
                <span className="w-0.5 h-3.5 bg-emerald-500 rounded-full animate-sound-bar [animation-delay:0.45s]" />
              </span>
              <span>Speaking</span>
              <Square className="w-3 h-3 fill-current" />
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTts}
            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold border transition ${
              ttsEnabled
                ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
            }`}
            title="Toggle Audio Read-Aloud (TTS)"
          >
            {ttsEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
            <span className="hidden xl:inline">{ttsEnabled ? copy.ttsOn : copy.ttsOff}</span>
          </button>

          {onLogout && (
            <button
              type="button"
              onClick={onLogout}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-bold bg-slate-100 hover:bg-red-50 hover:text-red-700 hover:border-red-200 border border-slate-200 text-slate-700 transition"
              title={`Signed in as ${userName || 'Citizen'} — Click to log out`}
            >
              <User className="w-3.5 h-3.5 text-emerald-700" />
              <span className="hidden sm:inline">{userName || 'Citizen'}</span>
              <LogOut className="w-3.5 h-3.5 opacity-70" />
            </button>
          )}
        </div>
      </div>
    </header>
  );
};
