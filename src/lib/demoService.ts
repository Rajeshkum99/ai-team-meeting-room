import type { AgentConfig } from '../config/agents';
import {
  buildEditorReply,
  buildInstagramEngineReply,
  buildThumbnailReply,
  buildYouTubeReply,
} from './botEngines';
import type { LanguageMode } from './language';

export interface StreamDemoOptions {
  agent: AgentConfig;
  userMessage: string;
  turnCount: number;
  resolvedLanguage?: LanguageMode;
  signal: AbortSignal;
  onDelta: (chunk: string) => void;
  /** Optional custom exact line (e.g., tile-tap greeting) */
  fixedText?: string;
}

export function buildDemoReply(
  agent: AgentConfig,
  userMessage: string,
  turnCount: number,
  fixedText?: string,
  resolvedLanguage: LanguageMode = 'en-IN'
): string {
  if (fixedText) return fixedText;

  switch (agent.id) {
    case 'instagram':
      return buildInstagramEngineReply(userMessage, turnCount, resolvedLanguage);
    case 'youtube':
      return buildYouTubeReply(userMessage, turnCount, resolvedLanguage);
    case 'thumbnail':
      return buildThumbnailReply(userMessage, turnCount, resolvedLanguage);
    case 'editor':
      return buildEditorReply(userMessage, turnCount, resolvedLanguage);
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
 * Ultra-fast streaming (3-word chunks every 12ms) so replies appear almost
 * instantly (~150ms total) while keeping smooth live caption feedback.
 */
export async function streamDemoReply({
  agent,
  userMessage,
  turnCount,
  resolvedLanguage = 'en-IN',
  signal,
  onDelta,
  fixedText,
}: StreamDemoOptions): Promise<string> {
  const fullText = buildDemoReply(agent, userMessage, turnCount, fixedText, resolvedLanguage);
  const tokens = fullText.match(/\S+\s*/g) ?? [fullText];
  let accumulated = '';
  const chunkSize = 3;

  for (let i = 0; i < tokens.length; i += chunkSize) {
    if (signal.aborted) {
      throw new DOMException('Aborted', 'AbortError');
    }
    const chunk = tokens.slice(i, i + chunkSize).join('');
    accumulated += chunk;
    onDelta(chunk);

    if (i + chunkSize < tokens.length) {
      await wait(12, signal);
    }
  }

  return accumulated;
}
