export interface AndroidSpeechBridge {
  isAvailable?: () => boolean;
  startListening?: (lang: string) => void;
  stopListening?: () => void;
  speak?: (text: string, pitch: number, rate: number, lang: string) => void;
  stopSpeaking?: () => void;
}

declare global {
  interface Window {
    AndroidSpeech?: AndroidSpeechBridge;
    __androidSpeechCallback?: (type: string, value: string) => void;
    __androidTtsCallback?: (type: string) => void;
  }
}
