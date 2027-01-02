import type { CSSProperties, RefObject } from 'react';
import { RefreshCw, UserRound, VideoOff, Volume2, VolumeX } from 'lucide-react';
import type { CameraFacing, CameraStatus } from '../hooks/useCamera';

export interface EmojiReaction {
  id: number;
  emoji: string;
  leftPercent: number;
  driftX: number;
  driftXEnd: number;
}

interface HostVideoSectionProps {
  meetingTitle: string;
  timerText: string;
  speakerOn: boolean;
  onToggleSpeaker: () => void;
  onFlipCamera: () => void;
  onRetryCamera: () => void;
  videoRef: RefObject<HTMLVideoElement | null>;
  cameraStatus: CameraStatus;
  cameraFacing: CameraFacing;
  cameraError?: string | null;
  reactions: EmojiReaction[];
  modeLabel: 'Demo' | 'Gemini Live';
  languageLabel: string;
  onCycleLanguage: () => void;
}

export function HostVideoSection({
  meetingTitle,
  timerText,
  speakerOn,
  onToggleSpeaker,
  onFlipCamera,
  onRetryCamera,
  videoRef,
  cameraStatus,
  cameraFacing,
  cameraError,
  reactions,
  modeLabel,
  languageLabel,
  onCycleLanguage,
}: HostVideoSectionProps) {
  const showVideo = cameraStatus === 'active';

  return (
    <section
      aria-label="Host video preview"
      className="relative flex-none overflow-hidden rounded-3xl border border-white/8 bg-[#12151c] shadow-lg"
      style={{ height: 'clamp(175px, 27dvh, 240px)' }}
    >
      {/* Live Camera Feed */}
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted
        className={`h-full w-full object-cover transition-opacity duration-300 ${
          showVideo ? 'opacity-100' : 'opacity-0'
        } ${cameraFacing === 'user' ? '-scale-x-100' : ''}`}
      />

      {/* Clean Fallback Avatar when camera permission is off / denied / unavailable */}
      {!showVideo && (
        <div className="host-fallback-bg absolute inset-0 flex flex-col items-center justify-center gap-2.5 px-5 pt-7">
          <div className="relative flex h-16 w-16 items-center justify-center rounded-full border border-white/12 bg-white/6 shadow-inner">
            <UserRound className="h-8 w-8 text-slate-300" strokeWidth={1.7} aria-hidden="true" />
            <span
              className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full border border-[#14171f] bg-[#20242e] text-slate-400"
              title={
                cameraStatus === 'denied'
                  ? 'Camera permission denied'
                  : cameraStatus === 'loading'
                    ? 'Starting camera'
                    : 'Camera off'
              }
            >
              <VideoOff className="h-3 w-3" aria-hidden="true" />
            </span>
          </div>

          <div className="flex flex-col items-center gap-1 text-center">
            <span className="text-xs font-medium tracking-wide text-slate-200">
              You · Host
            </span>
            {cameraError && (
              <p className="max-w-[260px] text-[10.5px] leading-snug text-amber-300/90">
                {cameraError}
              </p>
            )}
            <button
              type="button"
              onClick={onRetryCamera}
              className="rounded-full border border-white/10 bg-white/6 px-2.5 py-0.5 text-[11px] text-slate-300 transition-colors hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/60"
            >
              {cameraStatus === 'denied'
                ? 'Retry camera'
                : cameraStatus === 'loading'
                  ? 'Connecting camera...'
                  : 'Enable camera'}
            </button>
          </div>
        </div>
      )}

      {/* Top gradient scrim for crisp header legibility */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-20 bg-gradient-to-b from-black/75 via-black/35 to-transparent"
        aria-hidden="true"
      />

      {/* Overlay Header */}
      <header className="absolute inset-x-0 top-0 flex items-center justify-between gap-2 px-3.5 pt-3">
        <div className="min-w-0">
          <h1 className="truncate text-[15px] font-semibold leading-tight tracking-tight text-white">
            {meetingTitle}
          </h1>
          <div className="mt-1 flex items-center gap-2 text-[11px] font-medium text-slate-300">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-black/40 px-2 py-0.5 backdrop-blur-sm tabular-nums">
              <span className="live-dot h-1.5 w-1.5 rounded-full bg-rose-500" aria-hidden="true" />
              {timerText}
            </span>
            <span
              className={`inline-flex items-center rounded-full px-2 py-0.5 text-[10px] font-semibold backdrop-blur-sm ${
                modeLabel === 'Gemini Live'
                  ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-400/25'
                  : 'bg-white/10 text-slate-300 border border-white/10'
              }`}
            >
              {modeLabel}
            </span>
            <button
              type="button"
              id="btn-quick-language"
              onClick={onCycleLanguage}
              title="Tap to switch voice & reply language (Auto · हिन्दी · Hinglish · EN-IN)"
              aria-label={`Language: ${languageLabel}. Tap to switch.`}
              className="inline-flex items-center rounded-full border border-sky-400/30 bg-sky-500/18 px-2 py-0.5 text-[10px] font-semibold text-sky-200 backdrop-blur-sm transition-colors hover:bg-sky-500/30 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-300"
            >
              {languageLabel}
            </button>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          <button
            type="button"
            id="btn-speaker-toggle"
            onClick={onToggleSpeaker}
            aria-label={speakerOn ? 'Mute speaker output' : 'Unmute speaker output'}
            aria-pressed={!speakerOn}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
          >
            {speakerOn ? (
              <Volume2 className="h-4 w-4" aria-hidden="true" />
            ) : (
              <VolumeX className="h-4 w-4 text-rose-400" aria-hidden="true" />
            )}
          </button>

          <button
            type="button"
            id="btn-flip-camera"
            onClick={onFlipCamera}
            aria-label={`Flip camera (currently ${cameraFacing === 'user' ? 'front' : 'rear'})`}
            className="flex h-9 w-9 items-center justify-center rounded-full border border-white/12 bg-black/45 text-white backdrop-blur-sm transition-colors hover:bg-black/65 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/70"
          >
            <RefreshCw className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </header>

      {/* Bottom subtle gradient + host label when live video is shown */}
      {showVideo && (
        <div className="pointer-events-none absolute inset-x-0 bottom-0 flex items-center justify-between bg-gradient-to-t from-black/70 to-transparent px-3.5 pb-2.5 pt-6">
          <span className="rounded-full bg-black/40 px-2 py-0.5 text-[11px] font-medium text-white backdrop-blur-sm">
            You · Host
          </span>
        </div>
      )}

      {/* Floating emoji reactions overlay */}
      <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
        {reactions.map((item) => (
          <span
            key={item.id}
            className="floating-emoji absolute bottom-4 text-2xl select-none"
            style={
              {
                left: `${item.leftPercent}%`,
                '--drift-x': `${item.driftX}px`,
                '--drift-x-end': `${item.driftXEnd}px`,
              } as CSSProperties
            }
          >
            {item.emoji}
          </span>
        ))}
      </div>
    </section>
  );
}
