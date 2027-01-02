import type { AgentConfig } from '../config/agents';
import { AgentAvatarIcon } from './AgentAvatarIcon';

export type AgentActivityState = 'idle' | 'thinking' | 'speaking';

interface AgentCardProps {
  agent: AgentConfig;
  isSelected: boolean;
  activity: AgentActivityState;
  onSelect: (agentId: AgentConfig['id']) => void;
}

export function AgentCard({ agent, isSelected, activity, onSelect }: AgentCardProps) {
  const isBusy = activity === 'thinking' || activity === 'speaking';
  const statusLabel =
    activity === 'thinking'
      ? 'Thinking'
      : activity === 'speaking'
        ? 'Speaking'
        : 'Ready';

  return (
    <button
      type="button"
      id={`agent-card-${agent.id}`}
      data-agent-id={agent.id}
      data-state={activity}
      aria-pressed={isSelected}
      aria-label={`Talk to ${agent.name}${isBusy ? ` (${statusLabel})` : ''}`}
      onClick={() => onSelect(agent.id)}
      className="group relative flex h-full min-h-0 flex-col items-center justify-center overflow-hidden rounded-2xl bg-[#2e2f33] px-3 pb-7 pt-3 text-left transition-all duration-200 hover:bg-[#35373c] active:scale-[0.98] focus-visible:outline-2 focus-visible:outline-offset-2"
      style={{
        border: isBusy
          ? `1.5px solid ${agent.theme.borderActive}`
          : isSelected
            ? '1.5px solid rgba(255, 255, 255, 0.16)'
            : '1.5px solid rgba(255, 255, 255, 0.04)',
        boxShadow: isBusy ? `0 0 22px ${agent.theme.softBg}, inset 0 0 24px ${agent.theme.softBg}` : undefined,
        backgroundImage: isBusy
          ? `radial-gradient(circle at 50% 44%, ${agent.theme.softBg}, transparent 70%)`
          : undefined,
        outlineColor: agent.theme.primary,
      }}
    >
      {/* Solid blue circular 3-dot badge (matches attached screenshot exactly) */}
      {isBusy && (
        <div
          className="badge-pop absolute top-2.5 right-2.5 z-10 flex h-7 w-7 items-center justify-center gap-[2.5px] rounded-full bg-[#2f6fdf] shadow-md"
          aria-hidden="true"
        >
          <span className="speaking-dot h-[3.5px] w-[3.5px] rounded-full bg-white" />
          <span className="speaking-dot h-[3.5px] w-[3.5px] rounded-full bg-white" />
          <span className="speaking-dot h-[3.5px] w-[3.5px] rounded-full bg-white" />
        </div>
      )}

      {/* Centered circular 3D bear avatar with glowing double rings when active */}
      <div className="flex flex-1 items-center justify-center">
        <AgentAvatarIcon agent={agent} active={isBusy} activity={activity} />
      </div>

      {/* Bottom-left white agent name (matches attached screenshot layout) */}
      <span className="absolute bottom-2.5 left-3 right-3 truncate text-[12.5px] font-medium leading-tight tracking-tight text-white">
        {agent.name}
      </span>
    </button>
  );
}
