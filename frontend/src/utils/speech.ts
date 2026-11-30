import { Language } from '../types/sahulat';

const API_BASE = import.meta.env.VITE_API_BASE_URL || '';
let currentAudio: HTMLAudioElement | null = null;
const listeners = new Set<(speaking: boolean) => void>();

function notify(speaking: boolean): void {
  listeners.forEach((cb) => cb(speaking));
}

export function subscribeSpeaking(cb: (speaking: boolean) => void): () => void {
  listeners.add(cb);
  return () => listeners.delete(cb);
}

export function stopSpeaking(): void {
  if (currentAudio) {
    currentAudio.pause();
    currentAudio.src = '';
    currentAudio = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
  notify(false);
}

export async function speakText(text: string, language: Language): Promise<void> {
  if (typeof window === 'undefined') return;
  stopSpeaking();

  const clean = text.replace(/[*#_`]/g, '').trim();
  if (!clean) return;

  notify(true);

  try {
    const res = await fetch(`${API_BASE}/api/tts`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: clean, language }),
    });
    if (res.ok) {
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const audio = new Audio(url);
      currentAudio = audio;
      audio.onended = () => {
        URL.revokeObjectURL(url);
        currentAudio = null;
        notify(false);
      };
      audio.onerror = () => {
        URL.revokeObjectURL(url);
        currentAudio = null;
        notify(false);
      };
      await audio.play();
      return;
    }
  } catch {
    // Fall back to browser speechSynthesis below
  }

  if (!('speechSynthesis' in window)) {
    notify(false);
    return;
  }
  const utterance = new SpeechSynthesisUtterance(clean);
  const voices = window.speechSynthesis.getVoices();
  if (language === 'ur' || language === 'sd') {
    const urVoice = voices.find((v) => v.lang.toLowerCase().startsWith('ur'));
    if (urVoice) utterance.voice = urVoice;
    utterance.lang = 'ur-PK';
  } else {
    utterance.lang = 'en-US';
  }
  utterance.rate = 0.95;
  utterance.onend = () => notify(false);
  utterance.onerror = () => notify(false);
  window.speechSynthesis.speak(utterance);
}
