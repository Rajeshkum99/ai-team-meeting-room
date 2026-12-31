import type { AgentConfig } from '../config/agents';

interface AgentAvatarIconProps {
  agent: AgentConfig;
  size?: 'sm' | 'lg';
  active?: boolean;
}

export function AgentAvatarIcon({ agent, size = 'lg', active = false }: AgentAvatarIconProps) {
  if (size === 'sm') {
    return (
      <span
        className="inline-flex h-6 w-6 shrink-0 overflow-hidden rounded-full"
        style={{
          boxShadow: active ? `0 0 0 1.5px ${agent.theme.borderActive}, 0 0 10px ${agent.theme.glow}` : undefined,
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
      {/* Double concentric glowing neon rings around the bear avatar when active */}
      {active && (
        <>
          <span
            className="agent-glow-ring-animated pointer-events-none absolute -inset-[5px] rounded-full"
            style={{
              border: `2px solid ${agent.theme.borderActive}`,
              boxShadow: `0 0 14px ${agent.theme.glow}, inset 0 0 8px ${agent.theme.glow}`,
            }}
            aria-hidden="true"
          />
          <span
            className="agent-glow-ring-animated pointer-events-none absolute -inset-[10px] rounded-full"
            style={{
              border: `1.5px solid ${agent.theme.primary}aa`,
              boxShadow: `0 0 24px ${agent.theme.glow}`,
              animationDelay: '0.18s',
            }}
            aria-hidden="true"
          />
        </>
      )}

      <div
        className={`relative overflow-hidden rounded-full transition-transform duration-200 ${
          active ? 'avatar-talking' : ''
        }`}
        style={{
          width: 'clamp(74px, 11.5dvh, 102px)',
          height: 'clamp(74px, 11.5dvh, 102px)',
          boxShadow: active
            ? `0 0 22px ${agent.theme.glow}`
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
