import { useCallback, useEffect, useRef, useState } from 'react';
import type { AgentConfig } from '../config/agents';

import type { AndroidSpeechBridge } from '../types/android-bridge';

function getAndroidTtsBridge(): AndroidSpeechBridge | null {
  if (typeof window === 'undefined') return null;
  const bridge = window.AndroidSpeech;
  if (bridge && typeof bridge.speak === 'function') {
    return bridge;
  }
  return null;
}

function pickVoiceForAgent(
  voices: SpeechSynthesisVoice[],
  agent: AgentConfig
): SpeechSynthesisVoice | null {
  if (!voices.length) return null;

  for (const hint of agent.voice.preferredVoiceHints) {
    const match = voices.find((v) =>
      v.name.toLowerCase().includes(hint.toLowerCase())
    );
    if (match) return match;
  }

  const langPrefix = agent.voice.lang.split('-')[0].toLowerCase();
  const sameLang = voices.filter((v) =>
    v.lang.toLowerCase().startsWith(langPrefix)
  );
  if (sameLang.length) {
    const index =
      agent.id === 'instagram'
        ? 0
        : agent.id === 'youtube'
          ? Math.min(1, sameLang.length - 1)
          : agent.id === 'thumbnail'
            ? Math.min(2, sameLang.length - 1)
            : Math.min(3, sameLang.length - 1);
    return sameLang[index];
  }

  return voices[0];
}

export function useSpeechSynthesis() {
  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [ttsError, setTtsError] = useState<string | null>(null);
  const hasAndroidBridge = Boolean(getAndroidTtsBridge());
  const supported =
    hasAndroidBridge ||
    (typeof window !== 'undefined' && 'speechSynthesis' in window);

  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const pendingTimerRef = useRef<number | null>(null);
  const keepAliveRef = useRef<number | null>(null);
  const unlockedRef = useRef(false);
  const androidOnEndRef = useRef<(() => void) | null>(null);
  const androidOnStartRef = useRef<(() => void) | null>(null);

  const clearTimers = useCallback(() => {
    if (pendingTimerRef.current !== null) {
      window.clearTimeout(pendingTimerRef.current);
      pendingTimerRef.current = null;
    }
    if (keepAliveRef.current !== null) {
      window.clearInterval(keepAliveRef.current);
      keepAliveRef.current = null;
    }
  }, []);

  useEffect(() => {
    if (getAndroidTtsBridge()) {
      window.__androidTtsCallback = (type: string) => {
        if (type === 'start') {
          androidOnStartRef.current?.();
        } else if (type === 'end' || type === 'error') {
          const cb = androidOnEndRef.current;
          androidOnEndRef.current = null;
          androidOnStartRef.current = null;
          cb?.();
        }
      };
      return () => {
        delete window.__androidTtsCallback;
      };
    }

    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;

    const loadVoices = () => {
      setVoices(window.speechSynthesis.getVoices());
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      clearTimers();
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
      window.speechSynthesis.cancel();
    };
  }, [clearTimers]);

  const unlock = useCallback(() => {
    if (getAndroidTtsBridge()) {
      unlockedRef.current = true;
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window) || unlockedRef.current) {
      return;
    }
    try {
      const primer = new SpeechSynthesisUtterance('');
      primer.volume = 0;
      primer.rate = 10;
      window.speechSynthesis.speak(primer);
      unlockedRef.current = true;
    } catch {
      // Ignore if browser rejects empty primer
    }
  }, []);

  const stop = useCallback(() => {
    clearTimers();
    const androidBridge = getAndroidTtsBridge();
    if (androidBridge?.stopSpeaking) {
      androidOnEndRef.current = null;
      androidOnStartRef.current = null;
      try {
        androidBridge.stopSpeaking();
      } catch {
        // Ignore bridge stop error
      }
      return;
    }
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    activeUtteranceRef.current = null;
    try {
      if (window.speechSynthesis.speaking || window.speechSynthesis.pending) {
        window.speechSynthesis.cancel();
      }
    } catch {
      // Ignore cancel errors
    }
  }, [clearTimers]);

  const speak = useCallback(
    (
      text: string,
      agent: AgentConfig,
      options?: { onStart?: () => void; onEnd?: () => void }
    ) => {
      if (!supported || !text.trim()) {
        options?.onEnd?.();
        return;
      }

      setTtsError(null);
      clearTimers();

      const androidBridge = getAndroidTtsBridge();
      if (androidBridge?.speak) {
        androidOnStartRef.current = options?.onStart ?? null;
        androidOnEndRef.current = options?.onEnd ?? null;
        try {
          androidBridge.speak(text, agent.voice.pitch, agent.voice.rate, agent.voice.lang);
        } catch {
          setTtsError('Could not play agent voice on Android.');
          androidOnEndRef.current = null;
          androidOnStartRef.current = null;
          options?.onEnd?.();
        }
        return;
      }

      activeUtteranceRef.current = null;

      let finished = false;
      const finishOnce = () => {
        if (finished) return;
        finished = true;
        clearTimers();
        if (activeUtteranceRef.current === utterance) {
          activeUtteranceRef.current = null;
        }
        options?.onEnd?.();
      };

      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = agent.voice.lang;
      utterance.pitch = agent.voice.pitch;
      utterance.rate = agent.voice.rate;

      const latestVoices =
        voices.length > 0 ? voices : window.speechSynthesis.getVoices();
      const selectedVoice = pickVoiceForAgent(latestVoices, agent);
      if (selectedVoice) {
        utterance.voice = selectedVoice;
      }

      utterance.onstart = () => {
        if (activeUtteranceRef.current === utterance) {
          options?.onStart?.();
          keepAliveRef.current = window.setInterval(() => {
            if (window.speechSynthesis.paused) {
              window.speechSynthesis.resume();
            }
          }, 8000);
        }
      };

      utterance.onend = () => {
        if (activeUtteranceRef.current === utterance) {
          finishOnce();
        }
      };

      utterance.onerror = (event) => {
        if (activeUtteranceRef.current === utterance) {
          if (event.error === 'not-allowed') {
            setTtsError('Speaker blocked — tap anywhere once to enable voice audio.');
          } else if (event.error !== 'canceled' && event.error !== 'interrupted') {
            setTtsError(`Voice playback error (${event.error}).`);
          }
          finishOnce();
        }
      };

      activeUtteranceRef.current = utterance;

      const enqueue = () => {
        if (activeUtteranceRef.current !== utterance) return;
        try {
          if (window.speechSynthesis.paused) {
            window.speechSynthesis.resume();
          }
          window.speechSynthesis.speak(utterance);
        } catch {
          setTtsError('Could not play agent voice in this browser.');
          finishOnce();
        }
      };

      const wasBusy =
        window.speechSynthesis.speaking || window.speechSynthesis.pending;
      if (wasBusy) {
        window.speechSynthesis.cancel();
        pendingTimerRef.current = window.setTimeout(enqueue, 65);
      } else {
        enqueue();
      }
    },
    [supported, voices, clearTimers]
  );

  const clearTtsError = useCallback(() => setTtsError(null), []);

  return {
    supported,
    ttsError,
    clearTtsError,
    unlock,
    speak,
    stop,
  };
}
