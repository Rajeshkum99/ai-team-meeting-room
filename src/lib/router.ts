import type { AgentConfig, AgentId } from '../config/agents';

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function matchesTerm(text: string, term: string): boolean {
  const escaped = escapeRegExp(term.trim());
  if (!escaped) return false;
  const regex = new RegExp(`(^|[^a-z0-9])${escaped}([^a-z0-9]|$)`, 'i');
  return regex.test(text);
}

/**
 * Routes a user utterance or typed message to exactly ONE agent.
 * Priority:
 *  1. Earliest explicit agent name or alias mention (so "Instagram vs YouTube" picks the first addressed).
 *  2. Highest-scoring topic keyword match.
 *  3. Fallback to the currently active/selected agent.
 */
export function routePrompt(
  input: string,
  fallbackAgentId: AgentId,
  agents: AgentConfig[]
): AgentId {
  const trimmed = input.trim();
  if (!trimmed) return fallbackAgentId;

  // 1. Check explicit name/alias mentions and choose the earliest mention
  let bestAliasAgent: AgentId | null = null;
  let earliestIndex = Number.POSITIVE_INFINITY;

  for (const agent of agents) {
    const terms = [agent.name, agent.shortName, ...agent.routing.aliases];
    for (const term of terms) {
      const regex = new RegExp(`(^|[^a-z0-9])(${escapeRegExp(term.trim())})([^a-z0-9]|$)`, 'i');
      const match = regex.exec(trimmed);
      if (match) {
        const mentionIndex = match.index + match[1].length;
        if (mentionIndex < earliestIndex) {
          earliestIndex = mentionIndex;
          bestAliasAgent = agent.id;
        }
      }
    }
  }

  if (bestAliasAgent) {
    return bestAliasAgent;
  }

  // 2. Score by topic keywords
  let bestKeywordAgent: AgentId | null = null;
  let bestScore = 0;

  for (const agent of agents) {
    let score = 0;
    for (const keyword of agent.routing.keywords) {
      if (matchesTerm(trimmed, keyword)) {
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
