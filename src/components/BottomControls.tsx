import { useId, useRef, useState, type FormEvent } from 'react';
import {
  Mic,
  MicOff,
  MoreVertical,
  PhoneOff,
  SendHorizontal,
  Smile,
} from 'lucide-react';

const REACTION_EMOJIS = ['🔥', '👍', '👏', '😂', '✨', '💡'];

interface BottomControlsProps {
  isListening: boolean;
  micSupported: boolean;
  onToggleMic: () => void;
  onReaction: (emoji: string) => void;
  onOpenSettings: () => void;
  onEndCall: () => void;
  onSendMessage: (text: string) => void;
  activeAgentShortName: string;
}

export function BottomControls({
  isListening,
  micSupported,
  onToggleMic,
  onReaction,
  onOpenSettings,
  onEndCall,
  onSendMessage,
  activeAgentShortName,
}: BottomControlsProps) {
  const [message, setMessage] = useState('');
  const [fallbackMenuOpen, setFallbackMenuOpen] = useState(false);
  const emojiPopoverId = useId();
  const popoverRef = useRef<HTMLDivElement | null>(null);
  const supportsPopover =
    typeof HTMLElement !== 'undefined' &&
    Object.hasOwn(HTMLElement.prototype, 'popover');

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const trimmed = message.trim();
    if (!trimmed) return;
    onSendMessage(trimmed);
    setMessage('');
  };

  const handleEmojiPick = (emoji: string) => {
    onReaction(emoji);
    if (supportsPopover && popoverRef.current) {
      try {
        (popoverRef.current as HTMLElement & { hidePopover?: () => void }).hidePopover?.();
      } catch {
        // Already hidden
      }
    } else {
      setFallbackMenuOpen(false);
    }
  };

  const handleEmojiToggle = () => {
    if (!supportsPopover) {
      setFallbackMenuOpen((prev) => !prev);
    }
  };

  return (
    <footer className="flex-none space-y-2.5 pt-1">
      {/* Toolbar Row */}
      <div className="relative flex items-center justify-around px-1">
        {/* Emoji Picker (Native Popover + Safe Fallback) */}
        {supportsPopover ? (
          <div
            ref={popoverRef}
            id={emojiPopoverId}
            {...({ popover: 'auto' } as Record<string, string>)}
            className="m-auto mb-28 rounded-full border border-white/12 bg-[#1c2029]/95 px-2 py-1.5 shadow-2xl backdrop-blur-md"
          >
            <div className="flex items-center gap-1" role="group" aria-label="Send reaction">
              {REACTION_EMOJIS.map((emoji) => (
                <button
                  key={emoji}
                  type="button"
                  onClick={() => handleEmojiPick(emoji)}
                  aria-label={`React with ${emoji}`}
                  className="flex h-10 w-10 items-center justify-center rounded-full text-xl transition-transform hover:scale-125 hover:bg-white/10 active:scale-95 focus-visible:outline-2 focus-visible:outline-white/70"
                >
                  {emoji}
                </button>
              ))}
            </div>
          </div>
        ) : (
          fallbackMenuOpen && (
            <div
              className="absolute bottom-16 left-1/2 z-30 -translate-x-1/2 rounded-full border border-white/12 bg-[#1c2029]/95 px-2 py-1.5 shadow-2xl backdrop-blur-md"
              role="group"
              aria-label="Send reaction"
            >
              <div className="flex items-center gap-1">
                {REACTION_EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => handleEmojiPick(emoji)}
                    aria-label={`React with ${emoji}`}
                    className="flex h-10 w-10 items-center justify-center rounded-full text-xl transition-transform hover:scale-125 hover:bg-white/10 active:scale-95"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            </div>
          )
        )}

        {/* Mic Mute / Unmute */}
        <button
          type="button"
          id="btn-mic-toggle"
          onClick={onToggleMic}
          aria-pressed={isListening}
          aria-label={
            !micSupported
              ? 'Voice input unavailable in this browser'
              : isListening
                ? 'Mute microphone'
                : 'Unmute microphone and speak'
          }
          title={
            !micSupported
              ? 'Voice input not supported in this browser'
              : isListening
                ? 'Stop listening'
                : 'Tap to speak'
          }
          className={`relative flex h-13 w-13 items-center justify-center rounded-full transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80 ${
            isListening
              ? 'bg-emerald-500 text-[#07120c] hover:bg-emerald-400'
              : 'bg-[#232833] text-white hover:bg-[#2d3341]'
          }`}
        >
          {isListening && (
            <span
              className="mic-listening-ring pointer-events-none absolute inset-0 rounded-full border-2 border-emerald-400"
              aria-hidden="true"
            />
          )}
          {isListening ? (
            <Mic className="h-5 w-5" aria-hidden="true" />
          ) : (
            <MicOff className="h-5 w-5 text-slate-200" aria-hidden="true" />
          )}
        </button>

        {/* Emoji Reactions */}
        <button
          type="button"
          id="btn-emoji-toggle"
          onClick={handleEmojiToggle}
          {...(supportsPopover ? ({ popoverTarget: emojiPopoverId } as Record<string, string>) : {})}
          aria-label="Open emoji reactions"
          className="flex h-13 w-13 items-center justify-center rounded-full bg-[#232833] text-slate-100 transition-colors hover:bg-[#2d3341] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
        >
          <Smile className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* 3-Dot Menu (Settings Drawer) */}
        <button
          type="button"
          id="btn-settings-menu"
          onClick={onOpenSettings}
          aria-label="Open meeting settings"
          className="flex h-13 w-13 items-center justify-center rounded-full bg-[#232833] text-slate-100 transition-colors hover:bg-[#2d3341] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white/80"
        >
          <MoreVertical className="h-5 w-5" aria-hidden="true" />
        </button>

        {/* Red End Call */}
        <button
          type="button"
          id="btn-end-call"
          onClick={onEndCall}
          aria-label="End meeting call"
          className="flex h-13 w-15 items-center justify-center rounded-full bg-red-600 text-white shadow-lg shadow-red-900/40 transition-colors hover:bg-red-500 active:bg-red-700 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
        >
          <PhoneOff className="h-5 w-5" aria-hidden="true" />
        </button>
      </div>

      {/* Message Input Bar */}
      <form
        onSubmit={handleSubmit}
        className="flex items-center gap-2 rounded-full border border-white/10 bg-[#171b23] py-1.5 pr-1.5 pl-4 transition-colors focus-within:border-white/25"
      >
        <label htmlFor="meeting-message-input" className="sr-only">
          Send message to an AI agent
        </label>
        <input
          id="meeting-message-input"
          type="text"
          value={message}
          onChange={(e) => setMessage(e.target.value)}
          placeholder={`Send message... (e.g. "${activeAgentShortName}, pitch a hook")`}
          autoComplete="off"
          className="min-w-0 flex-1 bg-transparent text-[13.5px] text-white placeholder:text-slate-500 focus:outline-none"
        />
        <button
          type="submit"
          id="btn-send-message"
          disabled={!message.trim()}
          aria-label="Send message"
          className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-white text-[#0c0e12] transition-all hover:bg-slate-200 disabled:bg-white/12 disabled:text-slate-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
        >
          <SendHorizontal className="h-4 w-4" aria-hidden="true" />
        </button>
      </form>
    </footer>
  );
}
