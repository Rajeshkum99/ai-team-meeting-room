import { GoogleGenAI } from '@google/genai';
import type { AgentConfig } from '../config/agents';
import { estimateBeatSheet, scoreYouTubeTitle } from './botEngines';
import { humanizeText, lintCaption, scoreHook } from './igToolkit';

export type GeminiModelId = 'gemini-helium' | 'gemini-3.5-flash-lite';

export interface GeminiStreamOptions {
  apiKey: string;
  model: GeminiModelId;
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

/**
 * Runs the matching local analyzer before calling Gemini Live so the model
 * grounds its spoken reply in exact scores, timecodes, and lint results.
 */
function buildToolContext(agent: AgentConfig, userMessage: string): string {
  const lower = userMessage.toLowerCase();
  const colonIdx = userMessage.indexOf(':');
  const payload = colonIdx >= 0 ? userMessage.slice(colonIdx + 1).trim() : '';

  if (agent.id === 'instagram') {
    if (/\b(score|rate|check|test)\s+(?:this\s+|my\s+)?hook\b/i.test(lower) && payload) {
      const s = scoreHook(payload);
      return `\n\n[Tool output - hookscore]: ${s.score}/100 (${s.verdict}), weakest=${s.weakest}, dealbreakers=${s.flags.join('; ') || 'none'}, formula=${s.formula?.name || 'unclassified'}.`;
    }
    if (/\b(lint|check|review|score)\s+(?:my\s+|this\s+)?caption\b|\bcaption:/i.test(lower) && payload) {
      const c = lintCaption(payload);
      return `\n\n[Tool output - caption lint]: ${c.verdict}, ${c.characters}/2200 chars, ${c.hashtags.length}/5 hashtags, issues=${c.issues.join(' | ') || 'none'}.`;
    }
    if (/\b(humanize|de-?slop|slop)\b/i.test(lower) && payload) {
      const h = humanizeText(payload);
      return `\n\n[Tool output - humanizer]: cleaned="${h.clean}", removed=${h.removedInvisible} invisible, ${h.replacedTypographic} typographic, ${h.replacedSlop} slop terms.`;
    }
  }

  if (agent.id === 'youtube' && /\b(score|rate|check|review|test)\s+(?:this\s+|my\s+)?title\b|\btitle:/i.test(lower) && payload) {
    const t = scoreYouTubeTitle(payload);
    return `\n\n[Tool output - YouTube title score]: ${t.score}/100 (${t.verdict}, ${t.chars} chars), issues=${t.issues.join(' | ') || 'none'}.`;
  }

  if (agent.id === 'editor' && /\b(beat|beats|time|timing|sheet|script)\b/i.test(lower) && payload.length > 20) {
    const b = estimateBeatSheet(payload);
    return `\n\n[Tool output - beat sheet]: ${b.totalWords} words, ~${b.totalSec}s at ${b.wpm} wpm, loops=${b.loops}, warnings=${b.warnings.join(' | ') || 'none'}.`;
  }

  return '';
}

/**
 * Streams a live response from the Gemini Interactions API (@google/genai).
 * Re-specifies system_instruction every turn as required by Interactions API.
 */
export async function streamGeminiReply({
  apiKey,
  model,
  agent,
  userMessage,
  previousInteractionId,
  signal,
  onDelta,
}: GeminiStreamOptions): Promise<GeminiStreamResult> {
  const ai = new GoogleGenAI({ apiKey });
  const toolContext = buildToolContext(agent, userMessage);

  const stream = await ai.interactions.create({
    model,
    input: userMessage + toolContext,
    system_instruction: agent.systemPrompt,
    ...(previousInteractionId ? { previous_interaction_id: previousInteractionId } : {}),
    generation_config: {
      max_output_tokens: 240,
    },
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
