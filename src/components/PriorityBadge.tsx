import type { PriorityTier, SubtextStatus } from "@/lib/types";

const TIER_STYLES: Record<
  PriorityTier,
  { tag: string; scoreBox: string; stroke: string; bar: string }
> = {
  Hot: {
    tag: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
    scoreBox: "bg-[#B42318] text-white",
    stroke: "#B42318",
    bar: "bg-[#B42318]",
  },
  Warm: {
    tag: "bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]",
    scoreBox: "bg-[#9A3412] text-white",
    stroke: "#C2410C",
    bar: "bg-[#C2410C]",
  },
  Cold: {
    tag: "bg-[#F2F4F7] text-[#344054] border-[#D0D5DD]",
    scoreBox: "bg-[#475467] text-white",
    stroke: "#667085",
    bar: "bg-[#667085]",
  },
};

const SUBTEXT_STYLES: Record<SubtextStatus, string> = {
  ALIGNED: "bg-[#EAF2EE] text-[#1B4D3E] border-[#C6DFD3]",
  CAUTION: "bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]",
  MISMATCH: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
};

export function PriorityBadge({
  tier,
  score,
}: {
  tier: PriorityTier;
  score?: number;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded border px-1.5 py-0.5 text-[11px] font-medium leading-none ${TIER_STYLES[tier].tag}`}
    >
      <span
        className={`h-1.5 w-1.5 rounded-full ${TIER_STYLES[tier].bar}`}
        aria-hidden="true"
      />
      <span>{tier}</span>
      {typeof score === "number" && (
        <span className="font-mono tabular-nums opacity-90">{score}</span>
      )}
    </span>
  );
}

export function ScoreBlock({
  score,
  tier,
  size = 52,
}: {
  score: number;
  tier: PriorityTier;
  size?: number;
}) {
  const strokeWidth = 4.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clamped = Math.max(0, Math.min(100, score));
  const dashOffset = circumference - (clamped / 100) * circumference;

  return (
    <div
      className="relative flex shrink-0 items-center justify-center"
      style={{ width: size, height: size }}
      title={`Priority score: ${score} out of 100 (${tier})`}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E2DFD7"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={TIER_STYLES[tier].stroke}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={dashOffset}
          className="transition-all duration-300"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span className="font-mono text-sm font-semibold leading-none tabular-nums text-ink">
          {score}
        </span>
        <span className="mt-0.5 text-[8px] font-semibold uppercase tracking-wide text-ink-muted">
          {tier}
        </span>
      </div>
    </div>
  );
}

export function ScoreMiniBar({
  score,
  tier,
}: {
  score: number;
  tier: PriorityTier;
}) {
  const clamped = Math.max(0, Math.min(100, score));
  return (
    <div className="h-[3px] w-full overflow-hidden rounded-full bg-line/70">
      <div
        className={`h-full transition-all ${TIER_STYLES[tier].bar}`}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}

export function SubtextBadge({ status }: { status: SubtextStatus }) {
  return (
    <span
      className={`inline-flex items-center rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium leading-none ${SUBTEXT_STYLES[status]}`}
    >
      {status}
    </span>
  );
}
