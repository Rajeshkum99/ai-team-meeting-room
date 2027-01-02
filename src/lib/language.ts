export type LanguageMode =
  | 'auto'
  | 'hi-IN'
  | 'hinglish'
  | 'en-IN'
  | 'en-US'
  | 'ta-IN'
  | 'te-IN'
  | 'bn-IN'
  | 'mr-IN'
  | 'gu-IN'
  | 'pa-IN'
  | 'es-ES'
  | 'fr-FR'
  | 'ar-SA';

export interface LanguageOption {
  id: LanguageMode;
  label: string;
  shortLabel: string;
  sttLang: string;
  ttsLang: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  { id: 'auto', label: 'Auto (All Languages · Hindi + EN)', shortLabel: 'Auto', sttLang: 'hi-IN', ttsLang: 'en-IN' },
  { id: 'hi-IN', label: 'हिन्दी (Hindi)', shortLabel: 'हिन्दी', sttLang: 'hi-IN', ttsLang: 'hi-IN' },
  { id: 'hinglish', label: 'Hinglish (Hindi + English)', shortLabel: 'Hinglish', sttLang: 'en-IN', ttsLang: 'hi-IN' },
  { id: 'en-IN', label: 'English (India)', shortLabel: 'EN-IN', sttLang: 'en-IN', ttsLang: 'en-IN' },
  { id: 'en-US', label: 'English (US)', shortLabel: 'EN-US', sttLang: 'en-US', ttsLang: 'en-US' },
  { id: 'mr-IN', label: 'मराठी (Marathi)', shortLabel: 'मराठी', sttLang: 'mr-IN', ttsLang: 'mr-IN' },
  { id: 'bn-IN', label: 'বাংলা (Bengali)', shortLabel: 'বাংলা', sttLang: 'bn-IN', ttsLang: 'bn-IN' },
  { id: 'ta-IN', label: 'தமிழ் (Tamil)', shortLabel: 'தமிழ்', sttLang: 'ta-IN', ttsLang: 'ta-IN' },
  { id: 'te-IN', label: 'తెలుగు (Telugu)', shortLabel: 'తెలుగు', sttLang: 'te-IN', ttsLang: 'te-IN' },
  { id: 'gu-IN', label: 'ગુજરાતી (Gujarati)', shortLabel: 'ગુજરાતી', sttLang: 'gu-IN', ttsLang: 'gu-IN' },
  { id: 'pa-IN', label: 'ਪੰਜਾਬੀ (Punjabi)', shortLabel: 'ਪੰਜਾਬੀ', sttLang: 'pa-IN', ttsLang: 'pa-IN' },
  { id: 'es-ES', label: 'Español (Spanish)', shortLabel: 'ES', sttLang: 'es-ES', ttsLang: 'es-ES' },
  { id: 'fr-FR', label: 'Français (French)', shortLabel: 'FR', sttLang: 'fr-FR', ttsLang: 'fr-FR' },
  { id: 'ar-SA', label: 'العربية (Arabic)', shortLabel: 'AR', sttLang: 'ar-SA', ttsLang: 'ar-SA' },
];

const OPTION_MAP = new Map<LanguageMode, LanguageOption>(
  LANGUAGE_OPTIONS.map((o) => [o.id, o])
);

const STRONG_HINGLISH = new Set([
  'kya', 'kaise', 'kaisa', 'kaisi', 'batao', 'btao', 'banao', 'bnao', 'chahiye',
  'mera', 'meri', 'mere', 'mujhe', 'hindi', 'hinglish', 'nahi', 'nhi', 'karo',
  'kardo', 'karna', 'haan', 'han', 'bhai', 'yaar', 'samjhao', 'accha', 'achha',
  'likho', 'bolo', 'bolna', 'mein', 'liye', 'aur', 'dijiye', 'dedo', 'baat',
  'aap', 'tum', 'hum', 'sab', 'kitna', 'kitne', 'kyu', 'kyun', 'zaroor', 'thik',
  'theek', 'sahi', 'badhiya', 'jaldi', 'abhi', 'bahut', 'bhi', 'hai', 'hain',
]);

const LIGHT_HINGLISH = new Set(['ka', 'ki', 'ke', 'ko', 'se', 'pe', 'par', 'ye', 'yeh', 'wo', 'woh', 'ek']);

export function getLanguageOption(mode: LanguageMode): LanguageOption {
  return OPTION_MAP.get(mode) ?? LANGUAGE_OPTIONS[0];
}

/**
 * Detects target reply/speech language from the user's message and selected mode.
 */
export function resolveReplyLanguage(text: string, mode: LanguageMode): LanguageMode {
  if (mode !== 'auto') return mode;

  if (/[\u0900-\u097F]/.test(text)) return 'hi-IN'; // Devanagari (Hindi/Marathi)
  if (/[\u0980-\u09FF]/.test(text)) return 'bn-IN';
  if (/[\u0A00-\u0A7F]/.test(text)) return 'pa-IN';
  if (/[\u0A80-\u0AFF]/.test(text)) return 'gu-IN';
  if (/[\u0B80-\u0BFF]/.test(text)) return 'ta-IN';
  if (/[\u0C00-\u0C7F]/.test(text)) return 'te-IN';
  if (/[\u0600-\u06FF]/.test(text)) return 'ar-SA';

  const tokens = (text.toLowerCase().match(/[a-z]+/g) ?? []);
  const strongHits = tokens.filter((t) => STRONG_HINGLISH.has(t)).length;
  const lightHits = tokens.filter((t) => LIGHT_HINGLISH.has(t)).length;
  if (strongHits >= 1 || lightHits >= 2) {
    return 'hinglish';
  }

  return 'en-IN';
}

export function getSttLang(mode: LanguageMode): string {
  return getLanguageOption(mode).sttLang;
}

export function getTtsLang(resolved: LanguageMode): string {
  return getLanguageOption(resolved).ttsLang;
}

export function cycleQuickLanguage(current: LanguageMode): LanguageMode {
  const order: LanguageMode[] = ['auto', 'hi-IN', 'hinglish', 'en-IN'];
  const idx = order.indexOf(current);
  return order[(idx + 1) % order.length];
}

export function buildLanguageInstruction(mode: LanguageMode, resolved: LanguageMode): string {
  if (mode === 'hi-IN' || resolved === 'hi-IN') {
    return 'IMPORTANT LANGUAGE RULE: Reply strictly in natural, crisp Hindi (Devanagari script, हिन्दी). Use short spoken sentences so it sounds fast and natural on Text-to-Speech. Address the host as "सर".';
  }
  if (mode === 'hinglish' || resolved === 'hinglish') {
    return 'IMPORTANT LANGUAGE RULE: Reply in natural, conversational Hinglish (Roman-script Hindi mixed with English creator words). Keep it short and punchy for fast voice playback. Address the host as "Sir".';
  }
  if (mode !== 'auto' && mode !== 'en-US' && mode !== 'en-IN') {
    const opt = getLanguageOption(mode);
    return `IMPORTANT LANGUAGE RULE: Reply strictly in ${opt.label}. Keep it short and natural for voice playback.`;
  }
  return 'IMPORTANT LANGUAGE RULE: Always reply in the EXACT same language and script the user used (Hindi in Devanagari if Hindi, Hinglish if Hinglish, Tamil/Bengali/Marathi/Spanish/Arabic/etc. if they speak that language, English if English). Keep answers ultra-short (1-2 spoken sentences) for fastest voice response.';
}
