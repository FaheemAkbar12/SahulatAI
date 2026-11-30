import { Language } from '../types/sahulat';

export const KHAIRPUR_TALUKAS = [
  'Khairpur',
  'Kingri',
  'Gambat',
  'Sobhodero',
  'Kot Diji',
  'Faiz Ganj',
  'Nara',
  'Thari Mirwah',
  'Sukkur',
] as const;

export const UI_COPY: Record<
  Language,
  {
    dir: 'ltr' | 'rtl';
    appName: string;
    tagline: string;
    tabCommand: string;
    tabTracker: string;
    ttsOn: string;
    ttsOff: string;
    citizenNameLabel: string;
    talukaLabel: string;
    inputPlaceholder: string;
    sendBtn: string;
    holdToSpeak: string;
    recording: string;
    uploadDocsTitle: string;
    uploadDocsSub: string;
    quickStartTitle: string;
    traceTitle: string;
    traceEmpty: string;
    readinessTitle: string;
    openPacketBtn: string;
    trackerTitle: string;
    trackerSub: string;
    starterChips: { label: string; prompt: string }[];
  }
> = {
  en: {
    dir: 'ltr',
    appName: 'SahulatAI',
    tagline: 'SahulatGov • Zero-Rejection Civic & Utility Command Center',
    tabCommand: 'Command Center',
    tabTracker: 'Application & Complaint Tracker',
    ttsOn: 'Voice Read-Aloud: ON',
    ttsOff: 'Voice Read-Aloud: OFF',
    citizenNameLabel: 'Citizen Name',
    talukaLabel: 'Taluka / Tehsil',
    inputPlaceholder:
      'Describe your NADRA, Domicile, SEPCO/SSGC bill, or RTI request in English, Urdu, or Sindhi...',
    sendBtn: 'Audit & Route',
    holdToSpeak: 'Push to Talk (Sindhi / Urdu / English)',
    recording: 'Recording... Click to Stop & Send',
    uploadDocsTitle: 'Scan / Upload Documents & Utility Bills',
    uploadDocsSub: 'CNIC, B-Form, Birth Certificate, SEPCO or SSGC Bill (JPG, PNG, PDF)',
    quickStartTitle: 'Quick Civic & Utility Starters',
    traceTitle: 'Live Agent Reasoning & Tool Trace',
    traceEmpty:
      'Submit a voice note, text request, or document scan to watch Gemini 2.5 Flash audit, cross-check, and route your case in real time.',
    readinessTitle: 'Zero-Rejection Readiness',
    openPacketBtn: 'View 3-Page Journey Packet & Download PDF',
    trackerTitle: 'Saved Civic Applications & Utility Complaints',
    trackerSub: 'Track status from Prepared to Submitted & re-download your 3-Page Journey Packet anytime.',
    starterChips: [
      {
        label: 'Domicile & PRC (Kingri)',
        prompt: 'Domicile thahraano aahe, Kingri taluka. Check my readiness and required challan.',
      },
      {
        label: 'SEPCO Overbilling (Gambat)',
        prompt: 'Bijli jo bill wadhik aayo aahe (650 units vs 180 normal) in Gambat. Route my complaint.',
      },
      {
        label: 'RTI School Funds (Nara)',
        prompt: 'RTI application likhni hai Taluka Nara ke government school funds ke liye.',
      },
      {
        label: 'NADRA Smart CNIC (Kot Diji)',
        prompt: 'New 18+ NADRA Smart CNIC banwana hai Kot Diji mein. Documents aur fee batayein.',
      },
    ],
  },
  ur: {
    dir: 'rtl',
    appName: 'سہولت AI',
    tagline: 'سہولت گورنمنٹ • زیرو ریجیکشن شہری اور یوٹیلیٹی کمانڈ سینٹر',
    tabCommand: 'کمانڈ سینٹر',
    tabTracker: 'درخواست اور شکایت ٹریکر',
    ttsOn: 'آواز میں سنیں: آن',
    ttsOff: 'آواز میں سنیں: آف',
    citizenNameLabel: 'شہری کا نام',
    talukaLabel: 'تعلقہ / تحصیل',
    inputPlaceholder:
      'اپنا نادرا، ڈومیسائل، سیپکو/گیس بل یا RTI کا مسئلہ اردو، سندھی یا انگریزی میں لکھیں...',
    sendBtn: 'جانچ اور رہنمائی حاصل کریں',
    holdToSpeak: 'بول کر ریکارڈ کریں (اردو / سندھی / انگریزی)',
    recording: 'ریکارڈنگ جاری ہے... روکنے کے لیے کلک کریں',
    uploadDocsTitle: 'دستاویزات یا بل اپ لوڈ کریں',
    uploadDocsSub: 'شناختی کارڈ، ب فارم، پیدائشی سرٹیفکیٹ، بجلی یا گیس کا بل',
    quickStartTitle: 'فوری شہری خدمات منتخب کریں',
    traceTitle: 'لائیو ایجنٹ استدلال اور ٹول ٹریس',
    traceEmpty:
      'ریئل ٹائم دستاویزات کی جانچ اور دفتر کی رہنمائی دیکھنے کے لیے پیغام، آواز یا دستاویز بھیجیں۔',
    readinessTitle: 'تیاری کا اسکور',
    openPacketBtn: '3 صفحات کا جرنی پیکٹ دیکھیں اور PDF ڈاؤن لوڈ کریں',
    trackerTitle: 'محفوظ شدہ درخواستیں اور شکایات',
    trackerSub: 'اپنی درخواست کی صورتحال اپ ڈیٹ کریں اور کسی بھی وقت PDF دوبارہ ڈاؤن لوڈ کریں۔',
    starterChips: [
      {
        label: 'ڈومیسائل اور پی آر سی',
        prompt: 'مجھے کنگری تعلقہ سے ڈومیسائل بنوانا ہے، دستاویزات اور سرکاری فیس چیک کریں۔',
      },
      {
        label: 'بجلی کا زائد بل (سیپکو)',
        prompt: 'میرا سیپکو بجلی کا بل بہت زیادہ آیا ہے، گمبٹ میں شکایت کا طریقہ بتائیں۔',
      },
      {
        label: 'حقِ معلومات (RTI) درخواست',
        prompt: 'مجھے تعلقہ نارا کے اسکول فنڈز کے لیے RTI درخواست لکھنی ہے۔',
      },
      {
        label: 'نادرا نیا شناختی کارڈ',
        prompt: 'کوٹ ڈیجی میں نیا سمارٹ شناختی کارڈ بنوانے کے لیے کون سے کاغذات چاہئیں؟',
      },
    ],
  },
  sd: {
    dir: 'rtl',
    appName: 'سهولت AI',
    tagline: 'سهولت گورنمينٽ • زيرو ريجيڪشن شهري ۽ يوٽيلٽي ڪمانڊ سينٽر',
    tabCommand: 'ڪمانڊ سينٽر',
    tabTracker: 'درخواست ۽ شڪايت ٽريڪر',
    ttsOn: 'آواز ۾ ٻڌو: آن',
    ttsOff: 'آواز ۾ ٻڌو: آف',
    citizenNameLabel: 'شهري جو نالو',
    talukaLabel: 'تعلقو / تحصيل',
    inputPlaceholder:
      'پنهنجو نادرا، ڊوميسائل، بجلي/گيس بل يا RTI درخواست سنڌي، اردو يا انگريزي ۾ لکو...',
    sendBtn: 'جانچ ۽ رهنمائي حاصل ڪريو',
    holdToSpeak: 'ڳالهائي رڪارڊ ڪريو (سنڌي / اردو / انگريزي)',
    recording: 'رڪارڊنگ هلي رهي آهي... بند ڪرڻ لاءِ ڪلڪ ڪريو',
    uploadDocsTitle: 'دستاويز يا بل اپ لوڊ ڪريو',
    uploadDocsSub: 'شناختي ڪارڊ، ب-فارم، پيدائشي سرٽيفڪيٽ، سيپڪو يا گيس بل',
    quickStartTitle: 'تڪڙا شهري ۽ يوٽيلٽي آپشن',
    traceTitle: 'لائيو ايجنٽ ريزننگ ۽ ٽول ٽريس',
    traceEmpty:
      'لائيو دستاويزن جي جانچ ۽ آفيس روٽنگ ڏسڻ لاءِ آواز، پيغام يا دستاويز موڪليو.',
    readinessTitle: 'تياري جو اسڪور',
    openPacketBtn: '3-صفحن وارو سفر پيڪيٽ ڏسو ۽ PDF ڊائونلوڊ ڪريو',
    trackerTitle: 'محفوظ ٿيل درخواستون ۽ شڪايتون',
    trackerSub: 'پنهنجي ڪيس جي صورتحال اپڊيٽ ڪريو ۽ ڪنهن به وقت PDF ٻيهر ڊائونلوڊ ڪريو.',
    starterChips: [
      {
        label: 'ڊوميسائل ٺهرائڻو آهي',
        prompt: 'Domicile thahraano aahe, Kingri taluka. منهنجا دستاويز ۽ سرڪاري فيس چيڪ ڪريو.',
      },
      {
        label: 'بجلي جو بل وڌيڪ آيو آهي',
        prompt: 'Bijli jo bill wadhik aayo aahe گمبٽ تعلقي ۾، مهرباني ڪري شڪايت روٽ ڪريو.',
      },
      {
        label: 'RTI درخواست لکڻي آهي',
        prompt: 'تعلقي نارا جي اسڪول فنڊز بابت سنڌ RTI ايڪٽ تحت درخواست لکڻي آهي.',
      },
      {
        label: 'نادرا سمارٽ ڪارڊ',
        prompt: 'ڪوٽ ڏيجي ۾ نئون نادرا شناختي ڪارڊ ٺهرائڻ لاءِ ڪهڙا ڪاغذ گهرجن؟',
      },
    ],
  },
};
