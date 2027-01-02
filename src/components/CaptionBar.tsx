import { useEffect, useRef } from 'react';
import { Mic } from 'lucide-react';
import type { AgentConfig } from '../config/agents';
import { AgentAvatarIcon } from './AgentAvatarIcon';
import type { AgentActivityState } from './AgentCard';

interface CaptionBarProps {
  agent: AgentConfig;
  activity: AgentActivityState;
  captionText: string;
  interimUserText: string;
  isListening: boolean;
  micError: string | null;
}

export function CaptionBar({
  agent,
  activity,
  captionText,
  interimUserText,
  isListening,
  micError,
}: CaptionBarProps) {
  const scrollRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) {
      el.scrollTop = el.scrollHeight;
    }
  }, [captionText, interimUserText]);

  const isStreaming = activity === 'thinking' || activity === 'speaking';

  return (
    <section
      aria-label="Live captions"
      aria-live="polite"
      className="flex-none rounded-2xl border bg-[#1d1e21] px-3.5 py-2.5 shadow-inner"
      style={{
        borderColor: isStreaming ? `${agent.theme.primary}66` : 'rgba(255,255,255,0.06)',
      }}
    >
      <div className="mb-1 flex items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2">
          <AgentAvatarIcon agent={agent} size="sm" active={isStreaming} activity={activity} />
          <span className="truncate text-[12.5px] font-medium text-white">
            {agent.name}
          </span>
          {activity === 'thinking' && (
            <span
              className="text-[11px] font-medium"
              style={{ color: agent.theme.textAccent }}
            >
              Thinking...
            </span>
          )}
          {activity === 'speaking' && (
            <span
              className="inline-flex items-center gap-1.5 text-[11px] font-medium"
              style={{ color: agent.theme.textAccent }}
            >
              <span className="inline-flex h-2.5 items-end gap-[2px]" aria-hidden="true">
                <span className="eq-bar h-full w-[2px] rounded-full" style={{ backgroundColor: agent.theme.borderActive }} />
                <span className="eq-bar h-full w-[2px] rounded-full" style={{ backgroundColor: agent.theme.borderActive }} />
                <span className="eq-bar h-full w-[2px] rounded-full" style={{ backgroundColor: agent.theme.borderActive }} />
              </span>
              Speaking
            </span>
          )}
        </div>

        {isListening && (
          <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
            <Mic className="h-2.5 w-2.5" aria-hidden="true" />
            Listening
          </span>
        )}
      </div>

      <div
        ref={scrollRef}
        id="live-caption-text"
        className="caption-scroll max-h-[60px] min-h-[38px] overflow-y-auto text-[12.5px] leading-relaxed text-slate-200"
      >
        {interimUserText ? (
          <p className="italic text-emerald-300/90">“{interimUserText}”</p>
        ) : (
          <p>
            {captionText}
            {isStreaming && (
              <span
                className="stream-caret ml-0.5 inline-block h-3.5 w-[2px] translate-y-[2px] rounded-full"
                style={{ backgroundColor: agent.theme.primary }}
                aria-hidden="true"
              />
            )}
          </p>
        )}
      </div>

      {micError && (
        <p className="mt-1.5 text-[11px] text-amber-300/90">{micError}</p>
      )}
    </section>
  );
}
