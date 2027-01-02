import { useCallback, useEffect, useRef, useState } from 'react';
import {
  AGENT_MAP,
  AGENTS,
  DEFAULT_AGENT_ID,
  type AgentConfig,
  type AgentId,
} from './config/agents';
import { useCamera } from './hooks/useCamera';
import { useMeetingTimer } from './hooks/useMeetingTimer';
import { useSpeechRecognition } from './hooks/useSpeechRecognition';
import { useSpeechSynthesis } from './hooks/useSpeechSynthesis';
import { buildDemoReply, streamDemoReply } from './lib/demoService';
import { streamGeminiReply } from './lib/geminiService';
import { humanizeText } from './lib/igToolkit';
import {
  cycleQuickLanguage,
  getLanguageOption,
  getSttLang,
  getTtsLang,
  resolveReplyLanguage,
} from './lib/language';
import { routePrompt } from './lib/router';
import { loadSettings, saveSettings, type MeetingSettings } from './lib/storage';
import { type AgentActivityState } from './components/AgentCard';
import { AgentGrid } from './components/AgentGrid';
import { BottomControls } from './components/BottomControls';
import { CallEndedScreen } from './components/CallEndedScreen';
import { CaptionBar } from './components/CaptionBar';
import {
  HostVideoSection,
  type EmojiReaction,
} from './components/HostVideoSection';
import { SettingsDrawer } from './components/SettingsDrawer';

const MEETING_TITLE = 'Team update meeting';
const INITIAL_CAPTION =
  'Sir... tap any agent card or speak in हिन्दी, Hinglish, or English (Instagram, YouTube, Thumbnail, Editor).';

export function App() {
  const [settings, setSettings] = useState<MeetingSettings>(() => loadSettings());
  const [inCall, setInCall] = useState(true);
  const [selectedAgentId, setSelectedAgentId] = useState<AgentId>(DEFAULT_AGENT_ID);
  const [activeAgentId, setActiveAgentId] = useState<AgentId | null>(null);
  const [activeState, setActiveState] = useState<AgentActivityState>('idle');
  const [captionText, setCaptionText] = useState(INITIAL_CAPTION);
  const [turnCount, setTurnCount] = useState(0);
  const [reactions, setReactions] = useState<EmojiReaction[]>([]);

  const settingsDialogRef = useRef<HTMLDialogElement | null>(null);
  const turnAbortRef = useRef<AbortController | null>(null);
  const turnIdRef = useRef(0);
  const reactionIdRef = useRef(0);
  const interactionIdsRef = useRef<Partial<Record<AgentId, string>>>({});
  const selectedAgentRef = useRef<AgentId>(selectedAgentId);
  selectedAgentRef.current = selectedAgentId;
  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const turnCountRef = useRef(turnCount);
  turnCountRef.current = turnCount;

  const { formatted: timerText, reset: resetTimer } = useMeetingTimer(inCall);
  const { videoRef, facing, status: cameraStatus, errorMessage: cameraError, flipCamera, retryCamera, stopCamera } =
    useCamera(inCall);
  const tts = useSpeechSynthesis();

  const cancelActiveTurn = useCallback(() => {
    turnIdRef.current += 1;
    if (turnAbortRef.current) {
      turnAbortRef.current.abort();
      turnAbortRef.current = null;
    }
    tts.stop();
    setActiveAgentId(null);
    setActiveState('idle');
  }, [tts]);

  const startListeningRef = useRef<() => boolean>(() => false);
  const stopListeningRef = useRef<() => void>(() => {});
  const voiceSessionRef = useRef(false);

  const runAgentTurn = useCallback(
    async (
      targetAgentId: AgentId,
      userMessage: string,
      options?: { greetingOnly?: boolean; fromVoice?: boolean }
    ) => {
      // Strictly guarantee single speaker: cancel any previous stream + TTS first
      cancelActiveTurn();
      stopListeningRef.current();
      tts.unlock();

      const currentTurnId = turnIdRef.current;
      const controller = new AbortController();
      turnAbortRef.current = controller;

      const agent = AGENT_MAP[targetAgentId];
      const currentSettings = settingsRef.current;
      const resolvedLang = resolveReplyLanguage(userMessage, currentSettings.language);
      const replyTtsLang = getTtsLang(
        options?.greetingOnly ? currentSettings.language : resolvedLang
      );
      const greetingText =
        currentSettings.language === 'hi-IN'
          ? agent.greetingHi
          : currentSettings.language === 'hinglish'
            ? agent.greetingHinglish
            : agent.greetingLine;
      const useGemini =
        !options?.greetingOnly && Boolean(currentSettings.apiKey.trim());

      setSelectedAgentId(targetAgentId);
      setActiveAgentId(targetAgentId);
      setActiveState('thinking');
      setCaptionText(resolvedLang === 'hi-IN' ? 'सर...' : 'Sir...');

      let accumulated = '';
      let streamStarted = false;
      let streamDone = false;
      let speechDone = !currentSettings.ttsEnabled;
      let turnFinished = false;
      let safetyTimer: number | null = null;

      const finishTurnOnce = () => {
        if (turnFinished || turnIdRef.current !== currentTurnId) return;
        turnFinished = true;
        if (safetyTimer !== null) {
          window.clearTimeout(safetyTimer);
          safetyTimer = null;
        }
        setActiveAgentId(null);
        setActiveState('idle');
        if (
          settingsRef.current.autoListenAfterReply ||
          (options?.fromVoice && voiceSessionRef.current)
        ) {
          window.setTimeout(() => {
            if (turnIdRef.current === currentTurnId) {
              startListeningRef.current();
            }
          }, 80);
        }
      };

      const maybeFinish = () => {
        if (streamDone && speechDone) {
          finishTurnOnce();
        }
      };

      const scheduleSafety = (textLength: number) => {
        if (safetyTimer !== null) window.clearTimeout(safetyTimer);
        const safetyMs = Math.min(18000, Math.max(3200, textLength * 85));
        safetyTimer = window.setTimeout(finishTurnOnce, safetyMs);
      };

      const appendChunk = (chunk: string) => {
        if (turnIdRef.current !== currentTurnId) return;
        if (!streamStarted) {
          streamStarted = true;
          accumulated = '';
          setActiveState('speaking');
        }
        accumulated += chunk;
        setCaptionText(accumulated);
      };

      try {
        if (useGemini) {
          const result = await streamGeminiReply({
            apiKey: currentSettings.apiKey.trim(),
            model: currentSettings.model,
            language: currentSettings.language,
            resolvedLanguage: resolvedLang,
            agent,
            userMessage,
            previousInteractionId: interactionIdsRef.current[targetAgentId],
            signal: controller.signal,
            onDelta: appendChunk,
          });
          if (turnIdRef.current !== currentTurnId) return;
          if (result.interactionId) {
            interactionIdsRef.current[targetAgentId] = result.interactionId;
          }
          if (!accumulated && result.text) {
            accumulated = result.text;
            setCaptionText(accumulated);
            setActiveState('speaking');
          }
          if (currentSettings.autoHumanize && accumulated.trim()) {
            const humanized = humanizeText(accumulated).clean;
            if (humanized) {
              accumulated = humanized;
              setCaptionText(accumulated);
            }
          }
          streamDone = true;
          setTurnCount((count) => count + 1);
          if (currentSettings.ttsEnabled && accumulated.trim()) {
            tts.speak(accumulated, agent, {
              lang: replyTtsLang,
              onEnd: () => {
                speechDone = true;
                maybeFinish();
              },
            });
            scheduleSafety(accumulated.length);
          } else {
            speechDone = true;
            window.setTimeout(finishTurnOnce, 1600);
          }
        } else {
          // Compute Demo reply synchronously so speech starts INSIDE the user gesture
          const plannedText = buildDemoReply(
            agent,
            userMessage,
            turnCountRef.current,
            options?.greetingOnly ? greetingText : undefined,
            resolvedLang
          );
          if (currentSettings.ttsEnabled && plannedText.trim()) {
            setActiveState('speaking');
            tts.speak(plannedText, agent, {
              lang: replyTtsLang,
              onEnd: () => {
                speechDone = true;
                maybeFinish();
              },
            });
            scheduleSafety(plannedText.length);
          }
          accumulated = await streamDemoReply({
            agent,
            userMessage,
            turnCount: turnCountRef.current,
            resolvedLanguage: resolvedLang,
            signal: controller.signal,
            onDelta: appendChunk,
            fixedText: plannedText,
          });
          if (turnIdRef.current !== currentTurnId) return;
          streamDone = true;
          setTurnCount((count) => count + 1);
          if (!currentSettings.ttsEnabled) {
            window.setTimeout(finishTurnOnce, 1600);
          } else {
            maybeFinish();
          }
        }
      } catch (err) {
        if (controller.signal.aborted || turnIdRef.current !== currentTurnId) {
          if (safetyTimer !== null) window.clearTimeout(safetyTimer);
          return;
        }
        const errorLabel =
          err instanceof Error ? err.message.slice(0, 72) : 'connection issue';
        const fallbackText = buildDemoReply(
          agent,
          userMessage,
          turnCountRef.current,
          undefined,
          resolvedLang
        );
        accumulated = `Sir, Gemini live call failed (${errorLabel}). `;
        setCaptionText(accumulated);
        streamStarted = true;
        setActiveState('speaking');
        if (currentSettings.ttsEnabled) {
          tts.speak(fallbackText, agent, {
            lang: replyTtsLang,
            onEnd: () => {
              speechDone = true;
              maybeFinish();
            },
          });
          scheduleSafety(fallbackText.length);
        }
        try {
          await streamDemoReply({
            agent,
            userMessage,
            turnCount: turnCountRef.current,
            resolvedLanguage: resolvedLang,
            signal: controller.signal,
            fixedText: fallbackText,
            onDelta: (chunk) => {
              if (turnIdRef.current !== currentTurnId) return;
              accumulated += chunk;
              setCaptionText(accumulated);
            },
          });
          if (turnIdRef.current !== currentTurnId) return;
          streamDone = true;
          setTurnCount((count) => count + 1);
          if (!currentSettings.ttsEnabled) {
            window.setTimeout(finishTurnOnce, 1600);
          } else {
            maybeFinish();
          }
        } catch {
          if (safetyTimer !== null) window.clearTimeout(safetyTimer);
        }
      }
    },
    [cancelActiveTurn, tts]
  );

  const handleUserInput = useCallback(
    (text: string, fromVoice = false) => {
      const targetId = routePrompt(text, selectedAgentRef.current, AGENTS);
      void runAgentTurn(targetId, text, { fromVoice });
    },
    [runAgentTurn]
  );

  const recognition = useSpeechRecognition({
    lang: getSttLang(settings.language),
    onFinalTranscript: (transcript) => handleUserInput(transcript, true),
  });

  startListeningRef.current = recognition.startListening;
  stopListeningRef.current = recognition.stopListening;

  const handleToggleMic = () => {
    tts.unlock();
    if (recognition.isListening) {
      voiceSessionRef.current = false;
      recognition.stopListening();
      return;
    }
    if (activeState !== 'idle') {
      cancelActiveTurn();
    }
    voiceSessionRef.current = true;
    const started = recognition.startListening();
    if (!started) {
      voiceSessionRef.current = false;
    }
  };

  const handleSelectAgentTile = (agentId: AgentId) => {
    voiceSessionRef.current = false;
    void runAgentTurn(agentId, `Greet me as ${AGENT_MAP[agentId].name}`, {
      greetingOnly: true,
    });
  };

  const handleToggleSpeaker = () => {
    tts.unlock();
    const nextEnabled = !settings.ttsEnabled;
    if (!nextEnabled) {
      tts.stop();
    }
    const next = { ...settings, ttsEnabled: nextEnabled };
    setSettings(next);
    saveSettings(next);
  };

  const handleUpdateSettings = (next: MeetingSettings) => {
    setSettings(next);
    saveSettings(next);
  };

  const handleCycleLanguage = () => {
    const nextLang = cycleQuickLanguage(settings.language);
    const next = { ...settings, language: nextLang };
    setSettings(next);
    saveSettings(next);
  };

  const handleTestVoice = (agent: AgentConfig) => {
    tts.unlock();
    cancelActiveTurn();
    voiceSessionRef.current = false;
    const sampleText =
      settings.language === 'hi-IN'
        ? agent.greetingHi
        : settings.language === 'hinglish'
          ? agent.greetingHinglish
          : agent.greetingLine;
    setSelectedAgentId(agent.id);
    setActiveAgentId(agent.id);
    setActiveState('speaking');
    setCaptionText(sampleText);
    tts.speak(sampleText, agent, {
      lang: getTtsLang(settings.language),
      onEnd: () => {
        setActiveAgentId(null);
        setActiveState('idle');
      },
    });
  };

  const handleReaction = (emoji: string) => {
    const id = ++reactionIdRef.current;
    const leftPercent = 22 + Math.random() * 56;
    const driftX = (Math.random() - 0.5) * 28;
    const driftXEnd = driftX + (Math.random() - 0.5) * 44;
    setReactions((prev) => [
      ...prev.slice(-8),
      { id, emoji, leftPercent, driftX, driftXEnd },
    ]);
    window.setTimeout(() => {
      setReactions((prev) => prev.filter((item) => item.id !== id));
    }, 1850);
  };

  const handleOpenSettings = () => {
    settingsDialogRef.current?.showModal();
  };

  const handleCloseSettings = () => {
    settingsDialogRef.current?.close();
  };

  const handleEndCall = () => {
    voiceSessionRef.current = false;
    cancelActiveTurn();
    recognition.stopListening();
    stopCamera();
    setInCall(false);
  };

  const handleRejoin = () => {
    interactionIdsRef.current = {};
    setTurnCount(0);
    setSelectedAgentId(DEFAULT_AGENT_ID);
    setCaptionText(INITIAL_CAPTION);
    resetTimer();
    setInCall(true);
  };

  // Stop any lingering media on unmount
  useEffect(() => {
    return () => {
      if (turnAbortRef.current) turnAbortRef.current.abort();
      window.speechSynthesis?.cancel();
    };
  }, []);

  const displayedAgent = AGENT_MAP[activeAgentId ?? selectedAgentId];
  const modeLabel: 'Demo' | 'Gemini Live' = settings.apiKey.trim()
    ? 'Gemini Live'
    : 'Demo';

  return (
    <div className="flex min-h-dvh w-full items-center justify-center bg-[#050608] sm:p-4">
      {/* Decorative subtle radial halo behind desktop phone frame */}
      <div
        className="pointer-events-none fixed inset-0 hidden sm:block"
        style={{
          background:
            'radial-gradient(circle at 50% 45%, rgba(56,189,248,0.06), transparent 55%)',
        }}
        aria-hidden="true"
      />

      <main
        className="phone-frame safe-top safe-bottom relative flex w-full max-w-[430px] flex-col gap-3 overflow-hidden px-3.5 sm:rounded-[2.25rem] sm:border sm:border-white/10 sm:shadow-[0_24px_80px_rgba(0,0,0,0.85)]"
      >
        {inCall ? (
          <>
            <HostVideoSection
              meetingTitle={MEETING_TITLE}
              timerText={timerText}
              speakerOn={settings.ttsEnabled}
              onToggleSpeaker={handleToggleSpeaker}
              onFlipCamera={flipCamera}
              onRetryCamera={retryCamera}
              videoRef={videoRef}
              cameraStatus={cameraStatus}
              cameraFacing={facing}
              cameraError={cameraError}
              reactions={reactions}
              modeLabel={modeLabel}
              languageLabel={getLanguageOption(settings.language).shortLabel}
              onCycleLanguage={handleCycleLanguage}
            />

            <AgentGrid
              agents={AGENTS}
              selectedAgentId={selectedAgentId}
              activeAgentId={activeAgentId}
              activeState={activeState}
              onSelectAgent={handleSelectAgentTile}
            />

            <CaptionBar
              agent={displayedAgent}
              activity={activeAgentId === displayedAgent.id ? activeState : 'idle'}
              captionText={captionText}
              interimUserText={recognition.interimTranscript}
              isListening={recognition.isListening}
              micError={recognition.error ?? tts.ttsError}
            />

            <BottomControls
              isListening={recognition.isListening}
              micSupported={recognition.supported}
              onToggleMic={handleToggleMic}
              onReaction={handleReaction}
              onOpenSettings={handleOpenSettings}
              onEndCall={handleEndCall}
              onSendMessage={handleUserInput}
              activeAgentShortName={displayedAgent.shortName}
            />
          </>
        ) : (
          <CallEndedScreen
            meetingTitle={MEETING_TITLE}
            durationText={timerText}
            turnCount={turnCount}
            onRejoin={handleRejoin}
          />
        )}
      </main>

      <SettingsDrawer
        dialogRef={settingsDialogRef}
        settings={settings}
        onUpdateSettings={handleUpdateSettings}
        onTestVoice={handleTestVoice}
        onRunQuickPrompt={(prompt) => handleUserInput(prompt, false)}
        onClose={handleCloseSettings}
      />
    </div>
  );
}
