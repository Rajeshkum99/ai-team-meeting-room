import { Phone, RotateCcw } from 'lucide-react';

interface CallEndedScreenProps {
  meetingTitle: string;
  durationText: string;
  turnCount: number;
  onRejoin: () => void;
}

export function CallEndedScreen({
  meetingTitle,
  durationText,
  turnCount,
  onRejoin,
}: CallEndedScreenProps) {
  return (
    <div className="flex h-full flex-col items-center justify-center gap-6 px-6 text-center">
      <div className="flex h-20 w-20 items-center justify-center rounded-full border border-white/10 bg-white/5 shadow-xl">
        <Phone className="h-8 w-8 rotate-[135deg] text-red-400" aria-hidden="true" />
      </div>

      <div className="space-y-1.5">
        <h1 className="text-xl font-semibold tracking-tight text-white">
          Call ended
        </h1>
        <p className="text-sm text-slate-400">{meetingTitle}</p>
      </div>

      <div className="grid w-full max-w-[260px] grid-cols-2 gap-3">
        <div className="rounded-2xl border border-white/8 bg-[#161920] px-4 py-3">
          <p className="text-[11px] font-medium text-slate-400">Duration</p>
          <p className="mt-0.5 text-base font-semibold tabular-nums text-white">
            {durationText}
          </p>
        </div>
        <div className="rounded-2xl border border-white/8 bg-[#161920] px-4 py-3">
          <p className="text-[11px] font-medium text-slate-400">Replies</p>
          <p className="mt-0.5 text-base font-semibold tabular-nums text-white">
            {turnCount}
          </p>
        </div>
      </div>

      <button
        type="button"
        id="btn-rejoin-call"
        onClick={onRejoin}
        className="inline-flex items-center gap-2 rounded-full bg-emerald-500 px-6 py-3 text-sm font-semibold text-[#06140c] shadow-lg shadow-emerald-950/50 transition-colors hover:bg-emerald-400 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-300"
      >
        <RotateCcw className="h-4 w-4" aria-hidden="true" />
        Rejoin Meeting
      </button>
    </div>
  );
}
