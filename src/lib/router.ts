import type { AgentConfig, AgentId } from '../config/agents';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function isAsciiTerm(term: string): boolean {
  return /^[a-z0-9\s'-]+$/i.test(term);
}

function findTermIndex(text: string, term: string): number {
  const clean = term.trim();
  if (!clean) return -1;
  if (!isAsciiTerm(clean)) {
    // Support Devanagari / Tamil / Bengali / Arabic / non-Latin scripts cleanly
    return text.toLowerCase().indexOf(clean.toLowerCase());
  }
  const regex = new RegExp(`(^|[^a-z0-9])(${escapeRegExp(clean)})([^a-z0-9]|$)`, 'i');
  const match = regex.exec(text);
  return match ? match.index + match[1].length : -1;
}

/**
 * Routes a user utterance or typed message (in English, Hindi, Hinglish, or any script)
 * to exactly ONE agent.
 */
export function routePrompt(
  input: string,
  fallbackAgentId: AgentId,
  agents: AgentConfig[]
): AgentId {
  const trimmed = input.trim();
  if (!trimmed) return fallbackAgentId;

  // 1. Check explicit name/alias mentions (supports Latin AND Hindi/Devanagari names)
  let bestAliasAgent: AgentId | null = null;
  let earliestIndex = Number.POSITIVE_INFINITY;

  for (const agent of agents) {
    const terms = [agent.name, agent.shortName, ...agent.routing.aliases];
    for (const term of terms) {
      const idx = findTermIndex(trimmed, term);
      if (idx >= 0 && idx < earliestIndex) {
        earliestIndex = idx;
        bestAliasAgent = agent.id;
      }
    }
  }

  if (bestAliasAgent) {
    return bestAliasAgent;
  }

  // 2. Score by topic keywords (supports English, Hindi, and Hinglish)
  let bestKeywordAgent: AgentId | null = null;
  let bestScore = 0;

  for (const agent of agents) {
    let score = 0;
    for (const keyword of agent.routing.keywords) {
      if (findTermIndex(trimmed, keyword) >= 0) {
        score += 1;
      }
    }
    if (score > bestScore) {
      bestScore = score;
      bestKeywordAgent = agent.id;
    }
  }

  return bestKeywordAgent ?? fallbackAgentId;
}
