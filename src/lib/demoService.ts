import type { AgentConfig } from '../config/agents';
import { buildIgSkillDemoReply } from './igToolkit';

export interface StreamDemoOptions {
  agent: AgentConfig;
  userMessage: string;
  turnCount: number;
  signal: AbortSignal;
  onDelta: (chunk: string) => void;
  /** Optional custom exact line (e.g., tile-tap greeting) */
  fixedText?: string;
}

function extractTopic(raw: string, agent: AgentConfig): string {
  const cleaned = raw
    .replace(
      new RegExp(
        `\\b(hey|hi|hello|please|can you|could you|tell me|give me|pitch|make|help with|about|for|the|my|me|a|an|${agent.routing.aliases.join('|')}|${agent.shortName}|agent)\\b`,
        'gi'
      ),
      ' '
    )
    .replace(/[^\w\s'-]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();

  if (!cleaned || cleaned.length < 3) {
    return 'your next upload';
  }
  const words = cleaned.split(' ').slice(0, 6);
  return words.join(' ');
}

export function buildDemoReply(
  agent: AgentConfig,
  userMessage: string,
  turnCount: number,
  fixedText?: string
): string {
  if (fixedText) return fixedText;

  // Use the real instagram-agent-skill scorers, linter, humanizer, and 26 formulas for Instagram Agent
  if (agent.id === 'instagram') {
    const skillReply = buildIgSkillDemoReply(userMessage, turnCount);
    if (skillReply) return skillReply;
  }

  const topic = extractTopic(userMessage, agent);
  const template = agent.demoReplies[turnCount % agent.demoReplies.length];
  return template.replace(/\{topic\}/g, topic);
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
