import type { AgentConfig } from '../config/agents';

interface AgentAvatarIconProps {
  agent: AgentConfig;
  size?: 'sm' | 'lg';
  active?: boolean;
  activity?: 'idle' | 'thinking' | 'speaking';
}

export function AgentAvatarIcon({
  agent,
  size = 'lg',
  active = false,
  activity,
}: AgentAvatarIconProps) {
  const effectiveActivity = activity ?? (active ? 'speaking' : 'idle');
  const isActive = active || effectiveActivity === 'thinking' || effectiveActivity === 'speaking';

  if (size === 'sm') {
    return (
      <span
        className={`inline-flex h-6 w-6 shrink-0 overflow-hidden rounded-full ${
          isActive ? 'avatar-thinking' : ''
        }`}
        style={{
          boxShadow: isActive ? `0 0 0 1.5px ${agent.theme.borderActive}, 0 0 12px ${agent.theme.glow}` : undefined,
        }}
      >
        <img
          key={agent.id}
          src={agent.avatarUrl}
          alt=""
          loading="eager"
          decoding="sync"
          className="h-full w-full object-cover"
          draggable={false}
        />
      </span>
    );
  }

  return (
    <div className="relative flex items-center justify-center">
      {/* Expanding sonar ripple + double concentric glowing neon rings when active */}
      {isActive && (
        <>
          <span
            className="agent-sonar-ring pointer-events-none absolute -inset-[8px] rounded-full"
            style={{
              border: `2px solid ${agent.theme.borderActive}`,
              boxShadow: `0 0 18px ${agent.theme.glow}`,
            }}
            aria-hidden="true"
          />
          <span
            className="agent-glow-ring-animated pointer-events-none absolute -inset-[5px] rounded-full"
            style={{
              border: `2.5px solid ${agent.theme.borderActive}`,
              boxShadow: `0 0 16px ${agent.theme.glow}, inset 0 0 10px ${agent.theme.glow}`,
            }}
            aria-hidden="true"
          />
          <span
            className="agent-glow-ring-animated pointer-events-none absolute -inset-[11px] rounded-full"
            style={{
              border: `1.5px solid ${agent.theme.primary}cc`,
              boxShadow: `0 0 28px ${agent.theme.glow}`,
              animationDelay: '0.18s',
            }}
            aria-hidden="true"
          />
        </>
      )}

      <div
        className={`relative overflow-hidden rounded-full transition-transform duration-200 ${
          effectiveActivity === 'speaking'
            ? 'avatar-talking'
            : effectiveActivity === 'thinking'
              ? 'avatar-thinking'
              : ''
        }`}
        style={{
          width: 'clamp(74px, 11.5dvh, 102px)',
          height: 'clamp(74px, 11.5dvh, 102px)',
          boxShadow: isActive
            ? `0 0 26px ${agent.theme.glow}`
            : '0 4px 14px rgba(0, 0, 0, 0.35)',
        }}
      >
        <img
          src={agent.avatarUrl}
          alt={`${agent.name} mascot avatar`}
          className="h-full w-full object-cover"
          draggable={false}
        />
      </div>
    </div>
  );
}
