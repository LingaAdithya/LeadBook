import type { PriorityTier, SubtextStatus } from "@/lib/types";

const TIER_STYLES: Record<
  PriorityTier,
  { tag: string; scoreBox: string }
> = {
  Hot: {
    tag: "bg-[#FEF3F2] text-[#B42318] border-[#FECDCA]",
    scoreBox: "bg-[#B42318] text-white",
  },
  Warm: {
    tag: "bg-[#FFF7ED] text-[#9A3412] border-[#FED7AA]",
    scoreBox: "bg-[#9A3412] text-white",
  },
  Cold: {
    tag: "bg-[#F2F4F7] text-[#344054] border-[#D0D5DD]",
    scoreBox: "bg-[#475467] text-white",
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
}: {
  score: number;
  tier: PriorityTier;
}) {
  return (
    <div
      className={`flex h-12 w-12 shrink-0 flex-col items-center justify-center rounded-md ${TIER_STYLES[tier].scoreBox}`}
      title={`Priority score: ${score} out of 100 (${tier})`}
    >
      <span className="font-mono text-lg font-semibold leading-none tabular-nums">
        {score}
      </span>
      <span className="mt-0.5 text-[10px] font-medium leading-none opacity-90">
        {tier}
      </span>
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
