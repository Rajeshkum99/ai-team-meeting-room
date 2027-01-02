import { useEffect, useState, type RefObject } from 'react';
import { Eye, EyeOff, Globe, KeyRound, ShieldAlert, Sparkles, Volume2, Wand2, X } from 'lucide-react';
import { AGENTS, type AgentConfig } from '../config/agents';
import type { GeminiModelId } from '../lib/geminiService';
import { ALL_BOT_TEST_PROMPTS } from '../lib/botEngines';
import { IG_HOOK_FORMULAS, IG_SLOP_COUNT } from '../lib/igToolkit';
import { LANGUAGE_OPTIONS, type LanguageMode } from '../lib/language';
import type { MeetingSettings } from '../lib/storage';
import { AgentAvatarIcon } from './AgentAvatarIcon';

interface SettingsDrawerProps {
  dialogRef: RefObject<HTMLDialogElement | null>;
  settings: MeetingSettings;
  onUpdateSettings: (next: MeetingSettings) => void;
  onTestVoice: (agent: AgentConfig) => void;
  onRunQuickPrompt: (prompt: string) => void;
  onClose: () => void;
}

export function SettingsDrawer({
  dialogRef,
  settings,
  onUpdateSettings,
  onTestVoice,
  onRunQuickPrompt,
  onClose,
}: SettingsDrawerProps) {
  const [showKey, setShowKey] = useState(false);

  // Light-dismiss fallback for browsers without native <dialog closedby="any">
  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if ('closedBy' in HTMLDialogElement.prototype) return;

    const outside = (e: PointerEvent) => {
      const r = dialog.getBoundingClientRect();
      return e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom;
    };

    let pressedOutside = false;
    const onDown = (e: PointerEvent) => {
      pressedOutside = outside(e);
    };
    const onUp = (e: PointerEvent) => {
      if (pressedOutside && outside(e)) {
        dialog.close();
      }
      pressedOutside = false;
    };

    dialog.addEventListener('pointerdown', onDown);
    dialog.addEventListener('pointerup', onUp);
    return () => {
      dialog.removeEventListener('pointerdown', onDown);
      dialog.removeEventListener('pointerup', onUp);
    };
  }, [dialogRef]);

  const hasApiKey = Boolean(settings.apiKey.trim());

  return (
    <dialog
      ref={dialogRef}
      id="settings-dialog"
      aria-labelledby="settings-dialog-title"
      {...({ closedby: 'any' } as Record<string, string>)}
    >
      <div className="drawer-panel flex max-h-[84dvh] flex-col overflow-hidden rounded-t-3xl border border-white/10 bg-[#14171f] shadow-2xl sm:rounded-3xl">
        {/* Handle bar (mobile feel) */}
        <div className="flex justify-center pt-2.5 sm:hidden" aria-hidden="true">
          <span className="h-1 w-10 rounded-full bg-white/18" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between border-b border-white/8 px-5 py-3.5">
          <div>
            <h1 id="settings-dialog-title" className="text-base font-semibold text-white">
              Meeting Settings
            </h1>
            <p className="mt-0.5 text-xs text-slate-400">
              {hasApiKey
                ? `Connected · ${settings.model}`
                : 'Demo Mode · Built-in Speech & Smart Replies'}
            </p>
          </div>
          <button
            type="button"
            id="btn-close-settings"
            onClick={onClose}
            aria-label="Close settings"
            className="flex h-9 w-9 items-center justify-center rounded-full bg-white/6 text-slate-300 transition-colors hover:bg-white/12 hover:text-white focus-visible:outline-2 focus-visible:outline-white/70"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        {/* Scrollable body */}
        <div className="drawer-scroll space-y-5 overflow-y-auto px-5 py-4">
          {/* Active Mode Badge */}
          <div className="flex items-center justify-between rounded-2xl border border-white/8 bg-[#1b1f29] px-3.5 py-2.5">
            <div className="flex items-center gap-2.5">
              <Sparkles
                className={`h-4 w-4 ${hasApiKey ? 'text-emerald-400' : 'text-sky-400'}`}
                aria-hidden="true"
              />
              <div>
                <p className="text-xs font-semibold text-white">
                  {hasApiKey ? 'Gemini Live Brainpower' : 'Demo Mode Active'}
                </p>
                <p className="text-[11px] text-slate-400">
                  {hasApiKey
                    ? 'Streaming real replies via @google/genai'
                    : 'Paste a Gemini API key below to go live'}
                </p>
              </div>
            </div>
            <span
              className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                hasApiKey
                  ? 'bg-emerald-500/18 text-emerald-300'
                  : 'bg-sky-500/18 text-sky-300'
              }`}
            >
              {hasApiKey ? 'LIVE' : 'DEMO'}
            </span>
          </div>

          {/* All 4 Bots Live Skill Lab */}
          <div className="space-y-2 rounded-2xl border border-pink-400/20 bg-pink-500/8 p-3.5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                <Wand2 className="h-3.5 w-3.5 text-pink-300" aria-hidden="true" />
                <p className="text-xs font-semibold text-white">
                  All-Bots Live Test Lab
                </p>
              </div>
              <span className="rounded-full bg-pink-500/20 px-2 py-0.5 text-[10px] font-semibold text-pink-200">
                4 BOTS · 13 IG SKILLS
              </span>
            </div>
            <p className="text-[11px] text-slate-300">
              {IG_HOOK_FORMULAS.length} hook formulas · {IG_SLOP_COUNT} slop terms · YT title scorer · Thumbnail prompt · Editor beat sheet
            </p>
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {ALL_BOT_TEST_PROMPTS.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  id={`btn-bot-test-${item.id}`}
                  onClick={() => {
                    onClose();
                    onRunQuickPrompt(item.prompt);
                  }}
                  className="rounded-xl border border-white/10 bg-[#161920] px-2.5 py-2 text-[11px] font-medium text-slate-100 transition-colors hover:border-pink-400/40 hover:bg-[#1f232e]"
                >
                  {item.label}
                </button>
              ))}
            </div>
          </div>

          {/* Gemini API Key */}
          <div className="space-y-2">
            <label
              htmlFor="gemini-api-key-input"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-200"
            >
              <KeyRound className="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
              Gemini API Key
            </label>
            <div className="flex items-center gap-2 rounded-xl border border-white/10 bg-[#0f1218] px-3 py-2 focus-within:border-white/30">
              <input
                id="gemini-api-key-input"
                type={showKey ? 'text' : 'password'}
                value={settings.apiKey}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, apiKey: e.target.value })
                }
                placeholder="AIza..."
                autoComplete="off"
                spellCheck={false}
                className="min-w-0 flex-1 bg-transparent text-xs text-white placeholder:text-slate-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={() => setShowKey((prev) => !prev)}
                aria-label={showKey ? 'Hide API key' : 'Show API key'}
                className="text-slate-400 hover:text-white"
              >
                {showKey ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            <div className="flex items-start justify-between gap-3">
              <p className="flex items-start gap-1.5 text-[11px] leading-snug text-slate-400">
                <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-400" aria-hidden="true" />
                Stored locally in this browser for Phase 1. Use a restricted key for personal testing.
              </p>
              {hasApiKey && (
                <button
                  type="button"
                  onClick={() => onUpdateSettings({ ...settings, apiKey: '' })}
                  className="shrink-0 text-[11px] font-medium text-rose-400 hover:text-rose-300"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Language Selector */}
          <div className="space-y-2">
            <label
              htmlFor="language-select"
              className="flex items-center gap-1.5 text-xs font-semibold text-slate-200"
            >
              <Globe className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
              Language (Voice & Replies)
            </label>
            <select
              id="language-select"
              value={settings.language}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  language: e.target.value as LanguageMode,
                })
              }
              className="w-full rounded-xl border border-white/10 bg-[#0f1218] px-3 py-2.5 text-xs text-white focus:border-white/30 focus:outline-none"
            >
              {LANGUAGE_OPTIONS.map((opt) => (
                <option key={opt.id} value={opt.id}>
                  {opt.label}
                </option>
              ))}
            </select>
            <p className="text-[10.5px] leading-snug text-slate-400">
              Auto detects Hindi (हिन्दी), Hinglish, Tamil, Bengali, Marathi, Gujarati, Punjabi, Spanish, French, Arabic & English.
            </p>
          </div>

          {/* Model Selector */}
          <div className="space-y-2">
            <label
              htmlFor="gemini-model-select"
              className="block text-xs font-semibold text-slate-200"
            >
              Gemini Model
            </label>
            <select
              id="gemini-model-select"
              value={settings.model}
              onChange={(e) =>
                onUpdateSettings({
                  ...settings,
                  model: e.target.value as GeminiModelId,
                })
              }
              className="w-full rounded-xl border border-white/10 bg-[#0f1218] px-3 py-2.5 text-xs text-white focus:border-white/30 focus:outline-none"
            >
              <option value="gemini-3.5-flash-lite">gemini-3.5-flash-lite (Fastest default · minimal thinking)</option>
              <option value="gemini-3.1-flash-lite">gemini-3.1-flash-lite (Ultra-fast light)</option>
              <option value="gemini-helium">gemini-helium (Smartest everyday)</option>
            </select>
          </div>

          {/* Voice & Humanizer Toggles */}
          <div className="space-y-2.5 border-t border-white/8 pt-4">
            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#1b1f29] px-3.5 py-2.5">
              <div>
                <p className="text-xs font-semibold text-white">Auto-Humanize Replies (ig-human)</p>
                <p className="text-[11px] text-slate-400">
                  Strip em dashes, invisible chars & {IG_SLOP_COUNT} slop terms
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoHumanize}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    autoHumanize: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-pink-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#1b1f29] px-3.5 py-2.5">
              <div>
                <p className="text-xs font-semibold text-white">Agent Voice Output (TTS)</p>
                <p className="text-[11px] text-slate-400">
                  Read replies aloud with distinct pitch per agent
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.ttsEnabled}
                onChange={(e) =>
                  onUpdateSettings({ ...settings, ttsEnabled: e.target.checked })
                }
                className="h-4 w-4 accent-emerald-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl bg-[#1b1f29] px-3.5 py-2.5">
              <div>
                <p className="text-xs font-semibold text-white">Auto-listen after reply</p>
                <p className="text-[11px] text-slate-400">
                  Re-open mic when an agent finishes speaking
                </p>
              </div>
              <input
                type="checkbox"
                checked={settings.autoListenAfterReply}
                onChange={(e) =>
                  onUpdateSettings({
                    ...settings,
                    autoListenAfterReply: e.target.checked,
                  })
                }
                className="h-4 w-4 accent-emerald-500"
              />
            </label>
          </div>

          {/* Team Roster & Voice Preview */}
          <div className="space-y-2 border-t border-white/8 pt-4">
            <p className="text-xs font-semibold text-slate-200">
              AI Team Roster ({AGENTS.length})
            </p>
            <div className="space-y-1.5">
              {AGENTS.map((agent) => (
                <div
                  key={agent.id}
                  className="flex items-center justify-between gap-2 rounded-xl bg-[#1b1f29]/75 px-3 py-2"
                >
                  <div className="flex min-w-0 items-center gap-2.5">
                    <AgentAvatarIcon agent={agent} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {agent.name}
                      </p>
                      <p className="truncate text-[10.5px] text-slate-400">
                        {agent.role} · pitch {agent.voice.pitch.toFixed(2)}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => onTestVoice(agent)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-full border border-white/10 bg-white/6 px-2.5 py-1 text-[10.5px] font-medium text-slate-200 hover:bg-white/12"
                  >
                    <Volume2 className="h-3 w-3" aria-hidden="true" />
                    Test
                  </button>
                </div>
              ))}
            </div>
            <p className="text-[10.5px] text-slate-500">
              Edit <code className="text-slate-400">src/config/agents.ts</code> to customize prompts, colors, voices, or add more agents.
            </p>
          </div>
        </div>
      </div>
    </dialog>
  );
}
