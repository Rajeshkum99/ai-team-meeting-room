import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  error: string;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

import type { AndroidSpeechBridge } from '../types/android-bridge';

function getAndroidBridge(): AndroidSpeechBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = window.AndroidSpeech;
  if (bridge && typeof bridge.startListening === 'function') {
    return bridge;
  }
  return null;
}

function getSpeechRecognitionCtor(): SpeechRecognitionCtor | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtor;
    webkitSpeechRecognition?: SpeechRecognitionCtor;
  };
  return w.SpeechRecognition ?? w.webkitSpeechRecognition ?? null;
}

function isSecureContextForMic(): boolean {
  if (typeof window === 'undefined') return true;
  if (window.isSecureContext) return true;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

interface UseSpeechRecognitionOptions {
  onFinalTranscript: (transcript: string) => void;
  lang?: string;
}

export function useSpeechRecognition({
  onFinalTranscript,
  lang = 'hi-IN',
}: UseSpeechRecognitionOptions) {
  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const onFinalRef = useRef(onFinalTranscript);
  onFinalRef.current = onFinalTranscript;
  const langRef = useRef(lang);
  langRef.current = lang;
  const manualStopRef = useRef(false);

  const hasAndroidBridge = Boolean(getAndroidBridge());
  const supported = hasAndroidBridge || Boolean(getSpeechRecognitionCtor());
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [error, setError] = useState<string | null>(null);

  // Wire native Android SpeechRecognizer callbacks when running inside the APK
  useEffect(() => {
    if (!getAndroidBridge()) return;
    window.__androidSpeechCallback = (type: string, value: string) => {
      switch (type) {
        case 'start':
          setError(null);
          setIsListening(true);
          setInterimTranscript('');
          break;
        case 'partial':
          setInterimTranscript((value || '').trim());
          break;
        case 'final': {
          const text = (value || '').trim();
          setIsListening(false);
          setInterimTranscript('');
          if (text) {
            onFinalRef.current(text);
          }
          break;
        }
        case 'error':
          setIsListening(false);
          setInterimTranscript('');
          if (value && value !== 'aborted') {
            setError(value);
          }
          break;
        case 'end':
          setIsListening(false);
          setInterimTranscript('');
          break;
      }
    };
    return () => {
      delete window.__androidSpeechCallback;
    };
  }, []);

  const stopListening = useCallback(() => {
    manualStopRef.current = true;
    const bridge = getAndroidBridge();
    if (bridge?.stopListening) {
      try {
        bridge.stopListening();
      } catch {
        // Ignore bridge stop races
      }
      setIsListening(false);
      setInterimTranscript('');
      return;
    }

    const rec = recognitionRef.current;
    if (rec) {
      try {
        rec.stop();
      } catch {
        // Ignore if already stopped
      }
    }
    setIsListening(false);
    setInterimTranscript('');
  }, []);

  const startListening = useCallback(() => {
    const targetLang = langRef.current || 'hi-IN';
    const bridge = getAndroidBridge();
    if (bridge?.startListening) {
      manualStopRef.current = false;
      setError(null);
      try {
        bridge.startListening(targetLang);
        return true;
      } catch (err) {
        setIsListening(false);
        const msg = err instanceof Error ? err.message : 'Unable to start mic';
        setError(`Could not start microphone: ${msg}`);
        return false;
      }
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setError(
        'Voice input is not supported in this browser. Use Chrome or Edge on desktop/Android, or type below.'
      );
      return false;
    }

    if (!isSecureContextForMic()) {
      setError('Microphone requires HTTPS or localhost. Type your message below instead.');
      return false;
    }

    manualStopRef.current = false;
    setError(null);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort races
      }
      recognitionRef.current = null;
    }

    const recognition = new Ctor();
    recognition.lang = targetLang;
    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.maxAlternatives = 1;

    let emittedFinal = false;

    recognition.onstart = () => {
      setIsListening(true);
      setInterimTranscript('');
    };

    recognition.onresult = (event) => {
      let interim = '';
      let finalChunk = '';

      for (let i = event.resultIndex; i < event.results.length; i += 1) {
        const result = event.results[i];
        const phrase = result[0]?.transcript ?? '';
        if (result.isFinal) {
          finalChunk += phrase;
        } else {
          interim += phrase;
        }
      }

      setInterimTranscript(interim.trim());

      if (finalChunk.trim() && !emittedFinal) {
        emittedFinal = true;
        setInterimTranscript('');
        onFinalRef.current(finalChunk.trim());
      }
    };

    recognition.onerror = (event) => {
      setIsListening(false);
      setInterimTranscript('');
      switch (event.error) {
        case 'not-allowed':
        case 'service-not-allowed':
          setError(
            'Microphone access is blocked (browser permission or sandboxed preview frame). Allow mic access or type below.'
          );
          break;
        case 'audio-capture':
          setError('No microphone detected — plug in a mic or type your message below.');
          break;
        case 'network':
          setError('Speech service network error — check connection or type below.');
          break;
        case 'no-speech':
          if (!manualStopRef.current) {
            setError('No speech heard — tap the mic and speak clearly.');
          }
          break;
        case 'aborted':
          break;
        default:
          setError(`Voice input error (${event.error}).`);
      }
    };

    recognition.onend = () => {
      setIsListening(false);
      setInterimTranscript('');
      if (recognitionRef.current === recognition) {
        recognitionRef.current = null;
      }
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      return true;
    } catch (err) {
      setIsListening(false);
      const msg = err instanceof Error ? err.message : 'Unable to start mic';
      setError(`Could not start microphone: ${msg}`);
      return false;
    }
  }, []);

  const toggleListening = useCallback(() => {
    if (isListening) {
      stopListening();
      return false;
    }
    return startListening();
  }, [isListening, startListening, stopListening]);

  const clearError = useCallback(() => setError(null), []);

  useEffect(() => {
    return () => {
      manualStopRef.current = true;
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch {
          // Ignore unmount cleanup errors
        }
      }
    };
  }, []);

  return {
    supported,
    isListening,
    interimTranscript,
    error,
    clearError,
    startListening,
    stopListening,
    toggleListening,
  };
}
