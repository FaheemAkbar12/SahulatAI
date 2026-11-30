import React, { useState } from 'react';
import {
  FileCheck2,
  MapPin,
  ShieldCheck,
  ArrowRight,
  UserPlus,
  LogIn,
  Loader2,
  Sparkles,
  Receipt,
} from 'lucide-react';
import { Language, UserProfile } from '../types/sahulat';
import { KHAIRPUR_TALUKAS } from '../data/i18n';
import { loginUser, signupUser } from '../utils/api';

interface LandingPageProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  onAuthenticated: (user: UserProfile) => void;
}

const LANDING_COPY: Record<
  Language,
  {
    dir: 'ltr' | 'rtl';
    topBanner: string;
    heroTitle: string;
    heroDesc: string;
    poweredBy: string;
    features: { title: string; desc: string }[];
    signupTab: string;
    loginTab: string;
    signupTitle: string;
    signupSub: string;
    loginTitle: string;
    loginSub: string;
    nameLabel: string;
    namePlaceholder: string;
    phoneLabel: string;
    phonePlaceholder: string;
    talukaLabel: string;
    passwordLabel: string;
    signupBtn: string;
    loginBtn: string;
    orchestratorLabel: string;
  }
> = {
  en: {
    dir: 'ltr',
    topBanner: 'DevFest Pakistan 2026 Buildathon Project • Agents of Change',
    heroTitle: 'The AI Agent Platform for Pakistani Civic & Utility Services.',
    heroDesc:
      'Rebuilding Pakistan’s manual processes using localized multimodal AI. Speak, scan CNIC/B-Form/bills, resolve SEPCO & SSGC disputes, and navigate Khairpur & Sukkur public offices in Urdu, Sindhi, and English.',
    poweredBy: 'Powered by Gemini 2.5 Flash & Google Cloud • Khairpur 8 Talukas',
    features: [
      {
        title: 'NADRA & Domicile Audit',
        desc: 'Audits CNIC, B-Form, and Birth Certificates for missing items and name spelling mismatches before you visit.',
      },
      {
        title: 'Utility Bill Router',
        desc: 'Analyzes SEPCO electricity & SSGC gas bills and routes complaints to online portals or local SDO offices.',
      },
      {
        title: 'Taluka Office Map',
        desc: 'Pinpoints local administrative offices across Khairpur’s 8 talukas and Sukkur HQ with Google Maps directions.',
      },
    ],
    signupTab: 'Create Profile (Sign Up)',
    loginTab: 'Log In',
    signupTitle: 'Create Your Citizen Profile',
    signupSub: 'Personalizes your taluka routing, letters, and application tracker.',
    loginTitle: 'Welcome Back to SahulatGov',
    loginSub: 'Sign in with your mobile number or ID to access your saved cases.',
    nameLabel: 'Full Name',
    namePlaceholder: 'Enter your full name',
    phoneLabel: 'Mobile Number or CNIC ID',
    phonePlaceholder: 'e.g., 0300-1234567',
    talukaLabel: 'Your Taluka / District',
    passwordLabel: 'Password / PIN (min 4 characters)',
    signupBtn: 'Create Profile & Launch Agent',
    loginBtn: 'Log In & Launch Agent',
    orchestratorLabel: 'SahulatAI Voice & Document Orchestrator',
  },
  ur: {
    dir: 'rtl',
    topBanner: 'ڈیو فیسٹ پاکستان 2026 بلڈاتھون پروجیکٹ • ایجنٹس آف چینج',
    heroTitle: 'پاکستانی شہری اور یوٹیلیٹی خدمات کے لیے AI ایجنٹ پلیٹ فارم۔',
    heroDesc:
      'پاکستان کے دستی سرکاری نظام کو مقامی ملٹی موڈل AI سے جدید بنائیں۔ اردو، سندھی اور انگریزی میں بولیں، شناختی کارڈ اور بل اسکین کریں، اور ضلع خیرپور و سکھر کے دفاتر کی فوری رہنمائی حاصل کریں۔',
    poweredBy: 'جیمنائی 2.5 فلیش اور گوگل کلاؤڈ سے تقویت یافتہ • خیرپور کی 8 تحصیلیں',
    features: [
      {
        title: 'نادرا اور ڈومیسائل آڈٹ',
        desc: 'دفتر جانے سے پہلے شناختی کارڈ، ب فارم اور پیدائشی سرٹیفکیٹ کی غلطیاں اور ہجے چیک کریں۔',
      },
      {
        title: 'یوٹیلیٹی بل روٹر',
        desc: 'سیپکو بجلی اور ایس ایس جی سی گیس بل کا تجزیہ کر کے آن لائن پورٹل یا مقامی دفتر کی رہنمائی حاصل کریں۔',
      },
      {
        title: 'تعلقہ دفاتر کا نقشہ',
        desc: 'خیرپور کی 8 تحصیلوں اور سکھر ہیڈ کوارٹر کے دفاتر کی لوکیشن اور گوگل میپس راستہ دیکھیں۔',
      },
    ],
    signupTab: 'پروفائل بنائیں (سائن اپ)',
    loginTab: 'لاگ ان کریں',
    signupTitle: 'اپنا شہری پروفائل بنائیں',
    signupSub: 'آپ کا پروفائل آپ کے تعلقہ، درخواستوں اور کیس ٹریکر کو محفوظ رکھتا ہے۔',
    loginTitle: 'سہولت گورنمنٹ میں خوش آمدید',
    loginSub: 'اپنی محفوظ شدہ درخواستیں دیکھنے کے لیے لاگ ان کریں۔',
    nameLabel: 'مکمل نام',
    namePlaceholder: 'اپنا مکمل نام لکھیں',
    phoneLabel: 'موبائل نمبر یا شناختی کارڈ ID',
    phonePlaceholder: 'مثلاً 0300-1234567',
    talukaLabel: 'آپ کا تعلقہ / ضلع',
    passwordLabel: 'پاس ورڈ / پن (کم از کم 4 حروف)',
    signupBtn: 'پروفائل بنائیں اور ایجنٹ شروع کریں',
    loginBtn: 'لاگ ان کریں اور ایجنٹ شروع کریں',
    orchestratorLabel: 'سہولت AI صوتی اور دستاویزی آرکیسٹریٹر',
  },
  sd: {
    dir: 'rtl',
    topBanner: 'ڊيو فيسٽ پاڪستان 2026 بلڊاٿون پروجيڪٽ • ايجنٽس آف چينج',
    heroTitle: 'پاڪستاني شهري ۽ يوٽيلٽي خدمتن لاءِ AI ايجنٽ پليٽفارم.',
    heroDesc:
      'سنڌي، اردو ۽ انگريزي ۾ ڳالهايو، پنهنجو شناختي ڪارڊ، ب-فارم ۽ بجلي/گيس بل اسڪين ڪريو، ۽ خيرپور ضلعي جي 8 تعلقن ۽ سکر جي آفيسن جي درست رهنمائي حاصل ڪريو.',
    poweredBy: 'جيمنائي 2.5 فليش ۽ گوگل ڪلائوڊ تي ٻڌل • خيرپور جا 8 تعلقا',
    features: [
      {
        title: 'نادرا ۽ ڊوميسائل آڊٽ',
        desc: 'آفيس وڃڻ کان اڳ شناختي ڪارڊ، ب-فارم ۽ سرٽيفڪيٽن ۾ گهٽتائي ۽ نالي جي هجي چيڪ ڪريو.',
      },
      {
        title: 'يوٽيلٽي بل روٽر',
        desc: 'سيپڪو بجلي ۽ ايس ايس جي سي گيس بلن جو تجزيو ڪري آن لائن پورٽل يا مقامي آفيس ڏانهن موڪليو.',
      },
      {
        title: 'تعلقي آفيسن جو نقشو',
        desc: 'خيرپور جي 8 تعلقن ۽ سکر هيڊ ڪوارٽر جي آفيسن جي لوڪيشن ۽ گوگل ميپس رستو ڏسو.',
      },
    ],
    signupTab: 'پروفائل ٺاهيو (سائن اپ)',
    loginTab: 'لاگ ان ڪريو',
    signupTitle: 'پنهنجو شهري پروفائل ٺاهيو',
    signupSub: 'توهان جو پروفائل تعلقي روٽنگ، خطن ۽ ڪيس ٽريڪر کي ذاتي بڻائي ٿو.',
    loginTitle: 'سهولت گورنمينٽ ۾ ڀلي ڪري آيا',
    loginSub: 'پنهنجا محفوظ ڪيل ڪيس ڏسڻ لاءِ لاگ ان ڪريو.',
    nameLabel: 'پورو نالو',
    namePlaceholder: 'پنهنجو پورو نالو لکو',
    phoneLabel: 'موبائل نمبر يا شناختي ڪارڊ ID',
    phonePlaceholder: 'مثال: 0300-1234567',
    talukaLabel: 'توهان جو تعلقو / ضلعو',
    passwordLabel: 'پاسورڊ / پن (گهٽ ۾ گهٽ 4 اکر)',
    signupBtn: 'پروفائل ٺاهيو ۽ ايجنٽ هلايو',
    loginBtn: 'لاگ ان ڪريو ۽ ايجنٽ هلايو',
    orchestratorLabel: 'سهولت AI صوتي ۽ دستاويزي آرڪيسٽريٽر',
  },
};

export const LandingPage: React.FC<LandingPageProps> = ({
  language,
  onLanguageChange,
  onAuthenticated,
}) => {
  const [authMode, setAuthMode] = useState<'signup' | 'login'>('signup');
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [taluka, setTaluka] = useState('Khairpur');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const copy = LANDING_COPY[language];
  const rtlFontClass =
    language === 'ur' ? 'font-rtl-ur' : language === 'sd' ? 'font-rtl-sd' : '';
  const featureIcons = [ShieldCheck, Receipt, MapPin];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const user =
        authMode === 'signup'
          ? await signupUser({ name, phone, taluka, language, password })
          : await loginUser({ phone, password });
      onAuthenticated(user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      dir={copy.dir}
      className={`min-h-screen flex flex-col bg-gradient-to-b from-emerald-50/70 via-white to-slate-50 text-slate-900 ${rtlFontClass}`}
    >
      {/* Top Announcement Strip */}
      <div className="bg-emerald-50 border-b border-emerald-100 py-1.5 px-4 text-center text-[11px] font-bold text-emerald-800">
        {copy.topBanner}
      </div>

      {/* Clean White Navbar */}
      <nav
        dir="ltr"
        className="bg-white/90 backdrop-blur border-b border-slate-200 sticky top-0 z-20"
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-9 h-9 rounded-xl bg-[#01411C] flex items-center justify-center shadow-xs animate-crescent-float">
              <svg viewBox="0 0 64 64" className="w-5 h-5" aria-label="Pakistan Crescent and Star">
                <path d="M36 12a20 20 0 1 0 16.5 31.3A16 16 0 1 1 36 12z" fill="#FFFFFF" />
                <polygon
                  points="44,18 46.2,24.2 52.8,24.4 47.6,28.4 49.4,34.7 44,31 38.6,34.7 40.4,28.4 35.2,24.4 41.8,24.2"
                  fill="#FFFFFF"
                />
              </svg>
            </div>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              SahulatGov
            </span>
            <span className="text-[11px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
              SahulatAI
            </span>
          </div>

          <div className="flex items-center gap-2.5">
            <div className="flex bg-slate-100 p-1 rounded-xl border border-slate-200">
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
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition ${
                    language === item.code
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </nav>

      {/* Main Hero + Orchestrator Auth Card */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 py-8 lg:py-12 space-y-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          {/* Left Hero */}
          <div className="lg:col-span-6 space-y-5 animate-fade-slide-up">
            <h1 className="text-3xl sm:text-5xl font-extrabold text-slate-900 leading-[1.15] tracking-tight">
              {copy.heroTitle}
            </h1>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed max-w-xl">
              {copy.heroDesc}
            </p>
            <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-white border border-slate-200 shadow-2xs text-xs font-semibold text-slate-600">
              <Sparkles className="w-4 h-4 text-emerald-600" />
              <span>{copy.poweredBy}</span>
            </div>
          </div>

          {/* Right: Animated Voice Preview + Sign Up / Log In Card */}
          <div className="lg:col-span-6 animate-fade-slide-up">
            <div className="bg-white rounded-3xl shadow-xl border border-slate-200 overflow-hidden">
              {/* Top Animated Waveform Strip inspired by Reference */}
              <div className="bg-slate-50 border-b border-slate-200 px-5 py-3.5">
                <div className="flex items-center justify-between mb-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <span className="w-2 h-2 rounded-full bg-emerald-500 animate-ping" />
                    {copy.orchestratorLabel}
                  </span>
                  <span className="text-[11px] font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">
                    Active Session
                  </span>
                </div>
                <div className="flex items-center justify-center gap-1 h-7">
                  {[40, 70, 50, 95, 60, 100, 75, 45, 85, 60, 90, 50, 70, 40].map((h, idx) => (
                    <span
                      key={idx}
                      style={{
                        height: `${h}%`,
                        animationDelay: `${idx * 70}ms`,
                      }}
                      className="w-1 rounded-full bg-emerald-500/80 animate-sound-bar"
                    />
                  ))}
                </div>
              </div>

              {/* Sign Up / Log In Tabs */}
              <div className="grid grid-cols-2 bg-slate-100 p-1.5 border-b border-slate-200">
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('signup');
                    setError('');
                  }}
                  className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                    authMode === 'signup'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <UserPlus className="w-4 h-4" />
                  <span>{copy.signupTab}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setAuthMode('login');
                    setError('');
                  }}
                  className={`py-2.5 rounded-xl text-xs font-extrabold flex items-center justify-center gap-1.5 transition ${
                    authMode === 'login'
                      ? 'bg-emerald-600 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  <LogIn className="w-4 h-4" />
                  <span>{copy.loginTab}</span>
                </button>
              </div>

              <form onSubmit={handleSubmit} className="p-6 space-y-3.5">
                <div>
                  <h2 className="text-base font-extrabold text-slate-900">
                    {authMode === 'signup' ? copy.signupTitle : copy.loginTitle}
                  </h2>
                  <p className="text-xs text-slate-500 mt-0.5">
                    {authMode === 'signup' ? copy.signupSub : copy.loginSub}
                  </p>
                </div>

                {error && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-xs font-semibold text-red-700">
                    {error}
                  </div>
                )}

                {authMode === 'signup' && (
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {copy.nameLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={name}
                      onChange={(e) => setName(e.target.value)}
                      placeholder={copy.namePlaceholder}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 mb-1">
                      {copy.phoneLabel}
                    </label>
                    <input
                      type="text"
                      required
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder={copy.phonePlaceholder}
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                    />
                  </div>

                  {authMode === 'signup' && (
                    <div>
                      <label className="block text-xs font-bold text-slate-700 mb-1">
                        {copy.talukaLabel}
                      </label>
                      <select
                        value={taluka}
                        onChange={(e) => setTaluka(e.target.value)}
                        className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl bg-white focus:outline-none focus:ring-2 focus:ring-emerald-600"
                      >
                        {KHAIRPUR_TALUKAS.map((t) => (
                          <option key={t} value={t}>
                            {t === 'Sukkur' ? 'Sukkur (Divisional HQ)' : `${t} (Khairpur Mirs)`}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    {copy.passwordLabel}
                  </label>
                  <input
                    type="password"
                    required
                    minLength={4}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="••••••"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-xl focus:outline-none focus:ring-2 focus:ring-emerald-600"
                  />
                </div>

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white font-extrabold text-sm flex items-center justify-center gap-2 shadow-md transition"
                >
                  {submitting ? (
                    <Loader2 className="w-4 h-4 animate-spin" />
                  ) : (
                    <>
                      <span>{authMode === 'signup' ? copy.signupBtn : copy.loginBtn}</span>
                      <ArrowRight className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>

        {/* Bottom 3 Feature Cards inspired by Reference */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {copy.features.map((feat, idx) => {
            const Icon = featureIcons[idx];
            return (
              <div
                key={feat.title}
                style={{ animationDelay: `${idx * 100}ms` }}
                className="bg-white rounded-2xl p-5 border border-slate-200 shadow-xs hover:shadow-md hover:border-emerald-200 transition animate-fade-slide-up"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-700 mb-3">
                  <Icon className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-extrabold text-slate-900">{feat.title}</h3>
                <p className="text-xs text-slate-600 mt-1.5 leading-relaxed">{feat.desc}</p>
              </div>
            );
          })}
        </div>
      </main>
    </div>
  );
};
