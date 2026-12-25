"use client";

import { useMemo } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Flame,
  Layers,
  Loader2,
  Plus,
  Users,
} from "lucide-react";
import type { Lead, LeadCluster, ObjectionStat, PriorityTier } from "@/lib/types";
import { PriorityBadge, ScoreBlock, SubtextBadge } from "./PriorityBadge";

interface OverviewDashboardProps {
  leads: Lead[];
  objectionStats: ObjectionStat[];
  clusters: LeadCluster[];
  loading: boolean;
  seeding: boolean;
  onSeedDemo: () => void;
  onOpenNewLead: () => void;
  onOpenLead: (leadId: string) => void;
  onFilterQueue: (tier: "All" | PriorityTier) => void;
  onOpenCluster: (clusterKey: string) => void;
  onOpenPlaybookTag: (tag: string) => void;
}

export function OverviewDashboard({
  leads,
  objectionStats,
  clusters,
  loading,
  seeding,
  onSeedDemo,
  onOpenNewLead,
  onOpenLead,
  onFilterQueue,
  onOpenCluster,
  onOpenPlaybookTag,
}: OverviewDashboardProps) {
  const stats = useMemo(() => {
    const total = leads.length;
    const hot = leads.filter((l) => l.priorityTier === "Hot").length;
    const warm = leads.filter((l) => l.priorityTier === "Warm").length;
    const cold = leads.filter((l) => l.priorityTier === "Cold").length;
    const aligned = leads.filter(
      (l) => l.subtextSignal.status === "ALIGNED"
    ).length;
    const caution = leads.filter(
      (l) => l.subtextSignal.status === "CAUTION"
    ).length;
    const mismatch = leads.filter(
      (l) => l.subtextSignal.status === "MISMATCH"
    ).length;
    const avgScore =
      total > 0
        ? Math.round(leads.reduce((s, l) => s + l.priorityScore, 0) / total)
        : 0;
    const sprintBatches = clusters.filter((c) => c.leads.length >= 2);
    return {
      total,
      hot,
      warm,
      cold,
      aligned,
      caution,
      mismatch,
      avgScore,
      sprintBatches,
    };
  }, [leads, clusters]);

  const topLeads = useMemo(() => leads.slice(0, 4), [leads]);
  const topObjections = useMemo(
    () => objectionStats.filter((o) => o.count > 0).slice(0, 5),
    [objectionStats]
  );
  const maxObjCount = topObjections[0]?.count || 1;

  if (loading) {
    return (
      <div className="flex h-full items-center justify-center gap-2 bg-canvas text-sm text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" />
        Loading pipeline overview...
      </div>
    );
  }

  if (leads.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-canvas p-6 text-center">
        <div className="w-full max-w-md rounded-lg border border-line bg-surface p-8">
          <p className="font-mono text-[11px] font-medium text-accent">
            Leadbook workspace
          </p>
          <h1 className="mt-2 text-xl font-semibold tracking-tight text-ink">
            Start triaging inbound buyers
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-ink-secondary">
            Paste a raw WhatsApp inquiry, upload a portal CSV, or load 8
            sample leads to see priority scoring, subtext detection, objection
            patterns, and call sprints immediately.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-2.5">
            <button
              type="button"
              onClick={onOpenNewLead}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              Add first lead
            </button>
            <button
              type="button"
              onClick={onSeedDemo}
              disabled={seeding}
              className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-4 py-2 text-xs font-medium text-ink transition hover:bg-subtle disabled:opacity-50"
            >
              {seeding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Load 8 sample leads
            </button>
          </div>
        </div>
      </div>
    );
  }

  const pct = (n: number) =>
    stats.total > 0 ? Math.round((n / stats.total) * 100) : 0;

  return (
    <div className="h-full overflow-y-auto bg-canvas px-4 py-5 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-5">
        {/* Heading bar */}
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div>
            <h1 className="text-lg font-semibold tracking-tight text-ink sm:text-xl">
              Pipeline overview
            </h1>
            <p className="mt-0.5 text-xs text-ink-secondary">
              Instant read on who to call first, where buyers hesitate, and
              which inquiries need skepticism.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onFilterQueue("Hot")}
            className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:border-accent hover:text-accent"
          >
            Jump to Hot leads
            <ArrowRight className="h-3.5 w-3.5" />
          </button>
        </div>

        {/* 4 KPI cards with Attio/Linear 3px accent strip */}
        <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
          <button
            type="button"
            onClick={() => onFilterQueue("All")}
            className="group relative overflow-hidden rounded-lg border border-line bg-surface p-4 text-left transition hover:border-line-strong"
          >
            <div className="absolute inset-y-0 left-0 w-[3px] bg-accent" />
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[11px] font-medium">Total leads</span>
              <Users className="h-3.5 w-3.5" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink">
              {stats.total}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-ink-secondary">
              Avg score {stats.avgScore}/100
            </p>
          </button>

          <button
            type="button"
            onClick={() => onFilterQueue("Hot")}
            className="group relative overflow-hidden rounded-lg border border-line bg-surface p-4 text-left transition hover:border-[#FECDCA]"
          >
            <div className="absolute inset-y-0 left-0 w-[3px] bg-[#B42318]" />
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[11px] font-medium">Hot — call first</span>
              <Flame className="h-3.5 w-3.5 text-[#B42318]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-[#B42318]">
              {stats.hot}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-ink-secondary">
              {pct(stats.hot)}% of pipeline
            </p>
          </button>

          <div className="relative overflow-hidden rounded-lg border border-line bg-surface p-4 text-left">
            <div className="absolute inset-y-0 left-0 w-[3px] bg-[#C2410C]" />
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[11px] font-medium">Subtext risks</span>
              <AlertTriangle className="h-3.5 w-3.5 text-[#C2410C]" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink">
              {stats.mismatch + stats.caution}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-ink-secondary">
              {stats.mismatch} mismatch · {stats.caution} caution
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              stats.sprintBatches[0] &&
              onOpenCluster(stats.sprintBatches[0].clusterKey)
            }
            className="group relative overflow-hidden rounded-lg border border-line bg-surface p-4 text-left transition hover:border-line-strong"
          >
            <div className="absolute inset-y-0 left-0 w-[3px] bg-[#1B4D3E]" />
            <div className="flex items-center justify-between text-ink-muted">
              <span className="text-[11px] font-medium">Sprint batches</span>
              <Layers className="h-3.5 w-3.5 text-accent" />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold tabular-nums text-ink">
              {stats.sprintBatches.length}
            </p>
            <p className="mt-0.5 font-mono text-[11px] text-ink-secondary">
              {stats.sprintBatches.reduce((s, c) => s + c.leads.length, 0)} leads grouped
            </p>
          </button>
        </div>

        {/* Visual bars row: Priority distribution + Subtext radar health */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-lg border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-ink">
                Priority distribution
              </h2>
              <span className="font-mono text-[11px] text-ink-muted">
                {stats.total} ranked
              </span>
            </div>
            <div className="mt-3 flex h-3.5 w-full overflow-hidden rounded bg-subtle">
              {stats.hot > 0 && (
                <div
                  className="bg-[#B42318] transition-all"
                  style={{ width: `${(stats.hot / stats.total) * 100}%` }}
                  title={`Hot: ${stats.hot}`}
                />
              )}
              {stats.warm > 0 && (
                <div
                  className="bg-[#C2410C] transition-all"
                  style={{ width: `${(stats.warm / stats.total) * 100}%` }}
                  title={`Warm: ${stats.warm}`}
                />
              )}
              {stats.cold > 0 && (
                <div
                  className="bg-[#667085] transition-all"
                  style={{ width: `${(stats.cold / stats.total) * 100}%` }}
                  title={`Cold: ${stats.cold}`}
                />
              )}
            </div>
            <div className="mt-3.5 grid grid-cols-3 gap-2">
              {(
                [
                  ["Hot", stats.hot, "bg-[#B42318]"],
                  ["Warm", stats.warm, "bg-[#C2410C]"],
                  ["Cold", stats.cold, "bg-[#667085]"],
                ] as Array<[PriorityTier, number, string]>
              ).map(([tier, count, dot]) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => onFilterQueue(tier)}
                  className="rounded-md border border-line bg-canvas/60 px-3 py-2 text-left transition hover:border-line-strong hover:bg-subtle/60"
                >
                  <div className="flex items-center gap-1.5 text-[11px] text-ink-secondary">
                    <span className={`h-2 w-2 rounded-full ${dot}`} />
                    {tier}
                  </div>
                  <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink">
                    {count}{" "}
                    <span className="font-normal text-ink-muted">
                      ({pct(count)}%)
                    </span>
                  </p>
                </button>
              ))}
            </div>
          </section>

          <section className="rounded-lg border border-line bg-surface p-5">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-ink">
                Subtext radar health
              </h2>
              <span className="font-mono text-[11px] text-ink-muted">
                stated vs. phrasing
              </span>
            </div>
            <div className="mt-3 flex h-3.5 w-full overflow-hidden rounded bg-subtle">
              {stats.aligned > 0 && (
                <div
                  className="bg-[#1B4D3E] transition-all"
                  style={{ width: `${(stats.aligned / stats.total) * 100}%` }}
                  title={`Aligned: ${stats.aligned}`}
                />
              )}
              {stats.caution > 0 && (
                <div
                  className="bg-[#D97706] transition-all"
                  style={{ width: `${(stats.caution / stats.total) * 100}%` }}
                  title={`Caution: ${stats.caution}`}
                />
              )}
              {stats.mismatch > 0 && (
                <div
                  className="bg-[#B42318] transition-all"
                  style={{ width: `${(stats.mismatch / stats.total) * 100}%` }}
                  title={`Mismatch: ${stats.mismatch}`}
                />
              )}
            </div>
            <div className="mt-3.5 grid grid-cols-3 gap-2">
              <div className="rounded-md border border-[#C6DFD3] bg-[#EAF2EE]/60 px-3 py-2">
                <span className="font-mono text-[10px] font-medium text-accent">
                  ALIGNED
                </span>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink">
                  {stats.aligned}
                </p>
              </div>
              <div className="rounded-md border border-[#FED7AA] bg-[#FFF7ED]/70 px-3 py-2">
                <span className="font-mono text-[10px] font-medium text-[#9A3412]">
                  CAUTION
                </span>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink">
                  {stats.caution}
                </p>
              </div>
              <div className="rounded-md border border-[#FECDCA] bg-[#FEF3F2]/70 px-3 py-2">
                <span className="font-mono text-[10px] font-medium text-[#B42318]">
                  MISMATCH
                </span>
                <p className="mt-1 font-mono text-sm font-semibold tabular-nums text-ink">
                  {stats.mismatch}
                </p>
              </div>
            </div>
          </section>
        </div>

        {/* Lower Grid: Priority call list + Recurring objections */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-5">
          {/* Call Next List */}
          <section className="rounded-lg border border-line bg-surface lg:col-span-3">
            <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
              <h2 className="text-xs font-semibold text-ink">
                Call next — top ranked leads
              </h2>
              <button
                type="button"
                onClick={() => onFilterQueue("All")}
                className="text-[11px] font-medium text-accent hover:underline"
              >
                View all
              </button>
            </div>
            <ul className="divide-y divide-line">
              {topLeads.map((lead) => (
                <li key={lead.id}>
                  <button
                    type="button"
                    onClick={() => onOpenLead(lead.id)}
                    className="flex w-full items-center gap-3.5 px-5 py-3 text-left transition hover:bg-canvas/70"
                  >
                    <ScoreBlock
                      score={lead.priorityScore}
                      tier={lead.priorityTier}
                      size={44}
                    />
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="truncate text-sm font-semibold text-ink">
                          {lead.name}
                        </span>
                        <SubtextBadge status={lead.subtextSignal.status} />
                      </div>
                      <p className="mt-0.5 truncate text-xs text-ink-secondary">
                        <span className="font-mono font-medium text-ink">
                          {lead.budget}
                        </span>
                        <span className="mx-1.5 text-line-strong">·</span>
                        {lead.clusterKey}
                        <span className="mx-1.5 text-line-strong">·</span>
                        {lead.buyingTimeline}
                      </p>
                      <p className="mt-0.5 truncate text-[11px] text-ink-muted">
                        Next: {lead.recommendedNextAction}
                      </p>
                    </div>
                    <ArrowRight className="h-4 w-4 shrink-0 text-ink-muted" />
                  </button>
                </li>
              ))}
            </ul>
          </section>

          {/* Top Recurring Objections Bar Chart */}
          <section className="rounded-lg border border-line bg-surface p-5 lg:col-span-2">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold text-ink">
                Top recurring objections
              </h2>
              <span className="font-mono text-[11px] text-ink-muted">
                cross-lead
              </span>
            </div>
            {topObjections.length === 0 ? (
              <p className="mt-4 text-xs text-ink-muted">
                No objection tags extracted yet.
              </p>
            ) : (
              <div className="mt-4 space-y-3">
                {topObjections.map((obj) => (
                  <button
                    key={obj.tag}
                    type="button"
                    onClick={() => onOpenPlaybookTag(obj.tag)}
                    className="group block w-full text-left"
                  >
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      <span className="truncate font-medium text-ink group-hover:text-accent">
                        {obj.label}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] tabular-nums text-ink-muted">
                        {obj.count} lead{obj.count === 1 ? "" : "s"}
                      </span>
                    </div>
                    <div className="mt-1.5 h-2 w-full overflow-hidden rounded-sm bg-subtle">
                      <div
                        className="h-full bg-accent/85 transition-all group-hover:bg-accent"
                        style={{ width: `${(obj.count / maxObjCount) * 100}%` }}
                      />
                    </div>
                    {obj.winningAngles.length > 0 && (
                      <p className="mt-0.5 text-[10px] font-medium text-accent">
                        {obj.winningAngles.length} saved winning angle
                        {obj.winningAngles.length === 1 ? "" : "s"}
                      </p>
                    )}
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Ready Call Sprint Clusters */}
        {stats.sprintBatches.length > 0 && (
          <section>
            <h2 className="mb-2.5 text-xs font-semibold text-ink-secondary">
              Ready call sprint batches
            </h2>
            <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
              {stats.sprintBatches.map((cluster) => (
                <button
                  key={cluster.clusterKey}
                  type="button"
                  onClick={() => onOpenCluster(cluster.clusterKey)}
                  className="flex items-center justify-between gap-4 rounded-lg border border-line bg-surface px-4 py-3.5 text-left transition hover:border-accent"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-ink">
                      {cluster.clusterKey}
                    </p>
                    <p className="mt-0.5 truncate text-xs text-ink-secondary">
                      {cluster.leads.map((l) => l.name).join(" · ")}
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <PriorityBadge
                      tier={cluster.hotCount > 0 ? "Hot" : "Warm"}
                      score={cluster.leads[0]?.priorityScore}
                    />
                    <ArrowRight className="h-3.5 w-3.5 text-ink-muted" />
                  </div>
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
