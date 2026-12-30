import type { AgentConfig, AgentId } from '../config/agents';
import { AgentCard, type AgentActivityState } from './AgentCard';

interface AgentGridProps {
  agents: AgentConfig[];
  selectedAgentId: AgentId;
  activeAgentId: AgentId | null;
  activeState: AgentActivityState;
  onSelectAgent: (agentId: AgentId) => void;
}

export function AgentGrid({
  agents,
  selectedAgentId,
  activeAgentId,
  activeState,
  onSelectAgent,
}: AgentGridProps) {
  return (
    <section
      aria-label="AI Agents"
      className="grid min-h-0 flex-1 grid-cols-2 grid-rows-2 gap-3"
    >
      {agents.map((agent) => {
        const isCurrentSpeaker = activeAgentId === agent.id;
        return (
          <AgentCard
            key={agent.id}
            agent={agent}
            isSelected={selectedAgentId === agent.id}
            activity={isCurrentSpeaker ? activeState : 'idle'}
            onSelect={onSelectAgent}
          />
        );
      })}
    </section>
  );
}
