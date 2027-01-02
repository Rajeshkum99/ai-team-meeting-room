import type { GeminiModelId } from './geminiService';
import type { LanguageMode } from './language';

export interface MeetingSettings {
  apiKey: string;
  model: GeminiModelId;
  language: LanguageMode;
  ttsEnabled: boolean;
  autoListenAfterReply: boolean;
  autoHumanize: boolean;
}

const STORAGE_KEY = 'ai-team-meeting-room:settings:v1';

export const DEFAULT_SETTINGS: MeetingSettings = {
  apiKey: '',
  model: 'gemini-3.5-flash-lite',
  language: 'auto',
  ttsEnabled: true,
  autoListenAfterReply: false,
  autoHumanize: true,
};

export function loadSettings(): MeetingSettings {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<MeetingSettings>;
    const validModel: GeminiModelId =
      parsed.model === 'gemini-helium' || parsed.model === 'gemini-3.1-flash-lite'
        ? parsed.model
        : 'gemini-3.5-flash-lite';
    return {
      apiKey: typeof parsed.apiKey === 'string' ? parsed.apiKey : '',
      model: validModel,
      language: typeof parsed.language === 'string' ? (parsed.language as LanguageMode) : 'auto',
      ttsEnabled: typeof parsed.ttsEnabled === 'boolean' ? parsed.ttsEnabled : true,
      autoListenAfterReply:
        typeof parsed.autoListenAfterReply === 'boolean' ? parsed.autoListenAfterReply : false,
      autoHumanize:
        typeof parsed.autoHumanize === 'boolean' ? parsed.autoHumanize : true,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveSettings(settings: MeetingSettings): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or privacy-mode errors safely.
  }
}
