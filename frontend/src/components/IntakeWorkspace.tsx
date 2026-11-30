import React, { useRef, useState } from 'react';
import {
  Mic,
  Square,
  Upload,
  Send,
  FileText,
  X,
  Sparkles,
  User,
  MapPin,
  Loader2,
  Volume2,
} from 'lucide-react';
import { CaseRecord, ChatMessage, Language } from '../types/sahulat';
import { KHAIRPUR_TALUKAS, UI_COPY } from '../data/i18n';
import { speakText } from '../utils/speech';

interface IntakeWorkspaceProps {
  language: Language;
  citizenName: string;
  onCitizenNameChange: (name: string) => void;
  taluka: string;
  onTalukaChange: (taluka: string) => void;
  messages: ChatMessage[];
  isLoading: boolean;
  onSubmitRequest: (payload: {
    message: string;
    audioBlob?: Blob | null;
    files: File[];
  }) => Promise<void>;
  onOpenPacket: (record: CaseRecord) => void;
}

export const IntakeWorkspace: React.FC<IntakeWorkspaceProps> = ({
  language,
  citizenName,
  onCitizenNameChange,
  taluka,
  onTalukaChange,
  messages,
  isLoading,
  onSubmitRequest,
  onOpenPacket,
}) => {
  const copy = UI_COPY[language];
  const [inputText, setInputText] = useState('');
  const [selectedFiles, setSelectedFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<{ name: string; url: string; isImage: boolean }[]>([]);
  const [isRecording, setIsRecording] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);

  const handleFilesAdded = (fileList: FileList | null) => {
    if (!fileList) return;
    const incoming = Array.from(fileList);
    setSelectedFiles((prev) => [...prev, ...incoming]);
    const newPreviews = incoming.map((f) => ({
      name: f.name,
      url: f.type.startsWith('image/') ? URL.createObjectURL(f) : '',
      isImage: f.type.startsWith('image/'),
    }));
    setPreviews((prev) => [...prev, ...newPreviews]);
  };

  const removeFile = (index: number) => {
    setSelectedFiles((prev) => prev.filter((_, i) => i !== index));
    setPreviews((prev) => prev.filter((_, i) => i !== index));
  };

  const toggleRecording = async () => {
    if (isRecording && mediaRecorderRef.current) {
      mediaRecorderRef.current.stop();
      setIsRecording(false);
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const recorder = new MediaRecorder(stream);
      audioChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) audioChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        await onSubmitRequest({
          message: inputText.trim() || '[Voice recording submitted]',
          audioBlob,
          files: selectedFiles,
        });
        setInputText('');
        setSelectedFiles([]);
        setPreviews([]);
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setIsRecording(true);
    } catch {
      alert('Microphone permission is required for Push-to-Talk voice recording.');
    }
  };

  const handleSend = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (isLoading) return;
    if (!inputText.trim() && selectedFiles.length === 0) return;

    const msg = inputText.trim() || 'Please audit the attached document(s).';
    const filesToSend = [...selectedFiles];
    setInputText('');
    setSelectedFiles([]);
    setPreviews([]);
    await onSubmitRequest({ message: msg, files: filesToSend });
  };

  const rtlFontClass =
    language === 'ur' ? 'font-rtl-ur' : language === 'sd' ? 'font-rtl-sd' : '';

  return (
    <section
      dir={copy.dir}
      className={`bg-white rounded-2xl shadow-sm border border-slate-200 flex flex-col overflow-hidden ${rtlFontClass}`}
    >
      {/* Citizen Profile Bar */}
      <div className="bg-slate-50 border-b border-slate-200 px-4 py-3 grid grid-cols-1 sm:grid-cols-2 gap-3">
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
            <User className="w-3.5 h-3.5 text-emerald-700" />
            {copy.citizenNameLabel}
          </label>
          <input
            type="text"
            value={citizenName}
            onChange={(e) => onCitizenNameChange(e.target.value)}
            placeholder="e.g., Abdul Ghaffar"
            className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          />
        </div>
        <div>
          <label className="text-[11px] font-bold uppercase tracking-wider text-slate-500 flex items-center gap-1 mb-1">
            <MapPin className="w-3.5 h-3.5 text-civicBlue-700" />
            {copy.talukaLabel}
          </label>
          <select
            value={taluka}
            onChange={(e) => onTalukaChange(e.target.value)}
            className="w-full px-3 py-1.5 text-sm bg-white border border-slate-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-emerald-600"
          >
            {KHAIRPUR_TALUKAS.map((t) => (
              <option key={t} value={t}>
                {t === 'Sukkur' ? 'Sukkur (Divisional HQ)' : `${t} (Khairpur District)`}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Quick Starter Chips */}
      <div className="px-4 py-2.5 bg-emeraldCivic-50/70 border-b border-emerald-100">
        <div className="text-[11px] font-bold text-emeraldCivic-900 flex items-center gap-1 mb-1.5">
          <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
          {copy.quickStartTitle}
        </div>
        <div className="flex flex-wrap gap-1.5">
          {copy.starterChips.map((chip) => (
            <button
              key={chip.label}
              type="button"
              onClick={() => setInputText(chip.prompt)}
              className="text-xs px-2.5 py-1 rounded-full bg-white border border-emerald-200 text-emeraldCivic-900 hover:bg-emerald-600 hover:text-white transition font-medium shadow-2xs"
            >
              {chip.label}
            </button>
          ))}
        </div>
      </div>

      {/* Conversation Feed */}
      <div className="flex-1 min-h-[260px] max-h-[380px] overflow-y-auto p-4 space-y-3 bg-slate-50/40">
        {messages.length === 0 ? (
          <div className="text-center py-10 px-4 text-slate-500 text-sm">
            <p className="font-semibold text-slate-700 mb-1">
              Assalam-o-Alaikum! Welcome to SahulatAI (SahulatGov).
            </p>
            <p className="text-xs">
              Select a starter above, record your voice in Sindhi/Urdu/English, or drop a CNIC, B-Form, SEPCO, or SSGC bill image below.
            </p>
          </div>
        ) : (
          messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex flex-col animate-fade-slide-up ${msg.role === 'user' ? 'items-end' : 'items-start'}`}
            >
              <div
                className={`max-w-[90%] rounded-2xl px-4 py-3 text-sm shadow-xs ${
                  msg.role === 'user'
                    ? 'bg-civicBlue-900 text-white'
                    : 'bg-white border border-slate-200 text-slate-800'
                }`}
              >
                <div className="whitespace-pre-wrap leading-relaxed">{msg.text}</div>

                {msg.attachments && msg.attachments.length > 0 && (
                  <div className="mt-2 flex flex-wrap gap-1">
                    {msg.attachments.map((name, idx) => (
                      <span
                        key={idx}
                        className="text-[11px] px-2 py-0.5 rounded bg-white/15 border border-white/20"
                      >
                        📎 {name}
                      </span>
                    ))}
                  </div>
                )}

                {msg.role === 'assistant' && (
                  <div className="mt-3 pt-2.5 border-t border-slate-100 flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => speakText(msg.text, language)}
                      className="inline-flex items-center gap-1 text-xs font-semibold text-civicBlue-700 hover:underline"
                    >
                      <Volume2 className="w-3.5 h-3.5" />
                      Listen
                    </button>
                    {msg.caseRecord && (
                      <button
                        type="button"
                        onClick={() => onOpenPacket(msg.caseRecord!)}
                        className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-lg bg-emerald-600 text-white hover:bg-emerald-700 transition shadow-xs"
                      >
                        <FileText className="w-3.5 h-3.5" />
                        {copy.openPacketBtn}
                      </button>
                    )}
                  </div>
                )}
              </div>
            </div>
          ))
        )}
        {isLoading && (
          <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700 bg-emerald-50 border border-emerald-200 rounded-xl px-3 py-2 w-fit">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Gemini 2.5 Flash is auditing documents & querying Khairpur routing...</span>
          </div>
        )}
      </div>

      {/* Document Dropzone + Previews */}
      <div className="px-4 pt-3 border-t border-slate-200 bg-white">
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDragging(true);
          }}
          onDragLeave={() => setIsDragging(false)}
          onDrop={(e) => {
            e.preventDefault();
            setIsDragging(false);
            handleFilesAdded(e.dataTransfer.files);
          }}
          onClick={() => fileInputRef.current?.click()}
          className={`cursor-pointer border-2 border-dashed rounded-xl px-3 py-2.5 flex items-center justify-between gap-3 transition ${
            isDragging
              ? 'border-emerald-600 bg-emerald-50'
              : 'border-slate-300 hover:border-emerald-500 bg-slate-50/70'
          }`}
        >
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-lg bg-emerald-100 text-emerald-700 flex items-center justify-center shrink-0">
              <Upload className="w-4 h-4" />
            </div>
            <div>
              <div className="text-xs font-bold text-slate-800">{copy.uploadDocsTitle}</div>
              <div className="text-[11px] text-slate-500">{copy.uploadDocsSub}</div>
            </div>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept="image/*,.pdf"
            className="hidden"
            onChange={(e) => handleFilesAdded(e.target.files)}
          />
        </div>

        {previews.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {previews.map((p, idx) => (
              <div
                key={idx}
                className="relative flex items-center gap-1.5 bg-slate-100 border border-slate-200 rounded-lg p-1.5 pr-6 text-xs"
              >
                {p.isImage ? (
                  <img src={p.url} alt={p.name} className="w-8 h-8 object-cover rounded" />
                ) : (
                  <FileText className="w-5 h-5 text-civicBlue-700" />
                )}
                <span className="max-w-[120px] truncate font-medium">{p.name}</span>
                <button
                  type="button"
                  onClick={() => removeFile(idx)}
                  className="absolute right-1 top-1 text-slate-400 hover:text-red-600"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Text + Circular Mic Waveform Hero */}
      <form onSubmit={handleSend} className="p-4 bg-white flex flex-col gap-3">
        {/* Centered Voice Orb with Symmetrical Animated Waveform */}
        <div className="flex flex-col items-center justify-center py-3 px-4 rounded-2xl bg-gradient-to-b from-emerald-50/60 to-white border border-emerald-100">
          <div className="flex items-center justify-center gap-3">
            {/* Left Waveform Bars */}
            <div className="flex items-center gap-1 h-8">
              {[35, 65, 90, 50, 75, 40].map((h, i) => (
                <span
                  key={`l-${i}`}
                  style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }}
                  className={`w-1 rounded-full transition-all ${
                    isRecording
                      ? 'bg-red-500 animate-sound-bar'
                      : 'bg-emerald-500/70 animate-sound-bar'
                  }`}
                />
              ))}
            </div>

            {/* Central Circular Mic Button */}
            <button
              type="button"
              onClick={toggleRecording}
              disabled={isLoading}
              className={`w-14 h-14 rounded-full flex items-center justify-center shadow-lg transition-all duration-300 ${
                isRecording
                  ? 'bg-red-600 hover:bg-red-700 text-white scale-110 shadow-red-500/35'
                  : 'bg-gradient-to-br from-emerald-500 to-emerald-700 hover:from-emerald-600 hover:to-emerald-800 text-white animate-pulse-ring'
              }`}
              title={isRecording ? copy.recording : copy.holdToSpeak}
            >
              {isRecording ? <Square className="w-5 h-5 fill-current" /> : <Mic className="w-6 h-6" />}
            </button>

            {/* Right Waveform Bars */}
            <div className="flex items-center gap-1 h-8">
              {[40, 75, 50, 90, 65, 35].map((h, i) => (
                <span
                  key={`r-${i}`}
                  style={{ height: `${h}%`, animationDelay: `${i * 90}ms` }}
                  className={`w-1 rounded-full transition-all ${
                    isRecording
                      ? 'bg-red-500 animate-sound-bar'
                      : 'bg-emerald-500/70 animate-sound-bar'
                  }`}
                />
              ))}
            </div>
          </div>
          <span className="mt-2 text-xs font-bold text-slate-700">
            {isRecording ? copy.recording : copy.holdToSpeak}
          </span>
        </div>

        <div className="flex gap-2">
          <textarea
            rows={2}
            value={inputText}
            onChange={(e) => setInputText(e.target.value)}
            placeholder={copy.inputPlaceholder}
            className="flex-1 px-3.5 py-2.5 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600 resize-none"
          />
          <button
            type="submit"
            disabled={isLoading || (!inputText.trim() && selectedFiles.length === 0)}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white font-bold text-sm flex items-center gap-1.5 shadow-sm transition shrink-0"
          >
            <Send className="w-4 h-4" />
            <span className="hidden sm:inline">{copy.sendBtn}</span>
          </button>
        </div>
      </form>
    </section>
  );
};
