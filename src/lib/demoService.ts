import type { AgentConfig } from '../config/agents';
import {
  buildEditorReply,
  buildInstagramEngineReply,
  buildThumbnailReply,
  buildYouTubeReply,
} from './botEngines';

export interface StreamDemoOptions {
  agent: AgentConfig;
  userMessage: string;
  turnCount: number;
  signal: AbortSignal;
  onDelta: (chunk: string) => void;
  /** Optional custom exact line (e.g., tile-tap greeting) */
  fixedText?: string;
}

export function buildDemoReply(
  agent: AgentConfig,
  userMessage: string,
  turnCount: number,
  fixedText?: string
): string {
  if (fixedText) return fixedText;

  switch (agent.id) {
    case 'instagram':
      return buildInstagramEngineReply(userMessage, turnCount);
    case 'youtube':
      return buildYouTubeReply(userMessage, turnCount);
    case 'thumbnail':
      return buildThumbnailReply(userMessage, turnCount);
    case 'editor':
      return buildEditorReply(userMessage, turnCount);
    default: {
      const template = agent.demoReplies[turnCount % agent.demoReplies.length];
      return template.replace(/\{topic\}/g, userMessage.trim() || 'your next upload');
    }
  }
}

function wait(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = window.setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

/**
 * Simulates a real streaming AI response word-by-word so Demo Mode feels
 * instant, lively, and identical in UX to the live Gemini Interactions stream.
 */
export async function streamDemoReply({
  agent,
  userMessage,
  turnCount,
  signal,
  onDelta,
  fixedText,
}: StreamDemoOptions): Promise<string> {
  const fullText = buildDemoReply(agent, userMessage, turnCount, fixedText);
  const tokens = fullText.match(/\S+\s*/g) ?? [fullText];
  let accumulated = '';

  for (let i = 0; i < tokens.length; i += 1) {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const token = tokens[i];
    accumulated += token;
    onDelta(token);

    const hasPause = /[.,;:—!?]\s*$/.test(token);
    await wait(hasPause ? 78 : 34, signal);
  }

  return accumulated;
}
