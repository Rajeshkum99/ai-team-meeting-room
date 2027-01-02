import { GoogleGenAI } from '@google/genai';
import type { AgentConfig } from '../config/agents';
import { estimateBeatSheet, scoreYouTubeTitle } from './botEngines';
import { humanizeText, lintCaption, scoreHook } from './igToolkit';
import { buildLanguageInstruction, type LanguageMode } from './language';

export type GeminiModelId =
  | 'gemini-3.5-flash-lite'
  | 'gemini-3.1-flash-lite'
  | 'gemini-helium';

export interface GeminiStreamOptions {
  apiKey: string;
  model: GeminiModelId;
  language: LanguageMode;
  resolvedLanguage: LanguageMode;
  agent: AgentConfig;
  userMessage: string;
  previousInteractionId?: string;
  signal: AbortSignal;
  onDelta: (chunk: string) => void;
}

export interface GeminiStreamResult {
  text: string;
  interactionId?: string;
}

// Cache client instance per API key to avoid per-turn initialization overhead
let cachedKey = '';
let cachedClient: GoogleGenAI | null = null;

function getClient(apiKey: string): GoogleGenAI {
  if (!cachedClient || cachedKey !== apiKey) {
    cachedClient = new GoogleGenAI({ apiKey });
    cachedKey = apiKey;
  }
  return cachedClient;
}

function buildToolContext(agent: AgentConfig, userMessage: string): string {
  const lower = userMessage.toLowerCase();
  const colonIdx = userMessage.indexOf(':');
  const payload = colonIdx >= 0 ? userMessage.slice(colonIdx + 1).trim() : '';

  if (agent.id === 'instagram') {
    if (/\b(score|rate|check|test)\s+(?:this\s+|my\s+)?hook\b/i.test(lower) && payload) {
      const s = scoreHook(payload);
      return `\n[Tool: hookscore] ${s.score}/100 (${s.verdict}), weakest=${s.weakest}, dealbreakers=${s.flags.join('; ') || 'none'}, formula=${s.formula?.name || 'unclassified'}.`;
    }
    if (/\b(lint|check|review|score)\s+(?:my\s+|this\s+)?caption\b|\bcaption:/i.test(lower) && payload) {
      const c = lintCaption(payload);
      return `\n[Tool: caption lint] ${c.verdict}, ${c.characters}/2200 chars, ${c.hashtags.length}/5 tags, issues=${c.issues.join(' | ') || 'none'}.`;
    }
    if (/\b(humanize|de-?slop|slop)\b/i.test(lower) && payload) {
      const h = humanizeText(payload);
      return `\n[Tool: humanizer] cleaned="${h.clean}", removed=${h.removedInvisible} inv, ${h.replacedTypographic} typo, ${h.replacedSlop} slop.`;
    }
  }

  if (agent.id === 'youtube' && /\b(score|rate|check|review|test)\s+(?:this\s+|my\s+)?title\b|\btitle:/i.test(lower) && payload) {
    const t = scoreYouTubeTitle(payload);
    return `\n[Tool: YouTube title] ${t.score}/100 (${t.verdict}, ${t.chars} chars), issues=${t.issues.join(' | ') || 'none'}.`;
  }

  if (agent.id === 'editor' && /\b(beat|beats|time|timing|sheet|script)\b/i.test(lower) && payload.length > 20) {
    const b = estimateBeatSheet(payload);
    return `\n[Tool: beat sheet] ${b.totalWords} words, ~${b.totalSec}s at ${b.wpm} wpm, loops=${b.loops}, warnings=${b.warnings.join(' | ') || 'none'}.`;
  }

  return '';
}

/**
 * Low-latency multilingual streaming via Gemini Interactions API.
 * Uses thinking_level: 'minimal' on Flash-Lite models for instant spoken replies.
 */
export async function streamGeminiReply({
  apiKey,
  model,
  language,
  resolvedLanguage,
  agent,
  userMessage,
  previousInteractionId,
  signal,
  onDelta,
}: GeminiStreamOptions): Promise<GeminiStreamResult> {
  const ai = getClient(apiKey);
  const toolContext = buildToolContext(agent, userMessage);
  const langRule = buildLanguageInstruction(language, resolvedLanguage);

  const generationConfig: Record<string, unknown> = {
    max_output_tokens: 180,
  };
  if (model === 'gemini-3.5-flash-lite' || model === 'gemini-3.1-flash-lite') {
    generationConfig.thinking_level = 'minimal';
  }

  const stream = await ai.interactions.create({
    model,
    input: userMessage + toolContext,
    system_instruction: `${agent.systemPrompt}\n${langRule}`,
    ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
    generation_config: generationConfig,
    stream: true,
  });

  let fullText = '';
  let interactionId: string | undefined;

  for await (const event of stream) {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }

    if (event.event_type === 'interaction.created') {
      const id = (event as { interaction?: { id?: string } }).interaction?.id;
      if (id) interactionId = id;
    } else if (event.event_type === 'step.delta') {
      const delta = (event as { delta?: { type?: string; text?: string } }).delta;
      if (delta?.type === 'text' && delta.text) {
        fullText += delta.text;
        onDelta(delta.text);
      }
    } else if (event.event_type === 'interaction.completed') {
      const id = (event as { interaction?: { id?: string } }).interaction?.id;
      if (id) interactionId = id;
    }
  }

  return { text: fullText.trim(), interactionId };
}
