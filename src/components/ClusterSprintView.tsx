"use client";

import { useEffect, useState } from "react";
import { ArrowRight, Check, Link2, Loader2 } from "lucide-react";
import { formatObjectionTag } from "@/lib/intelligence";
import type { ClusterBrief, LeadCluster } from "@/lib/types";
import { PriorityBadge } from "./PriorityBadge";

interface ClusterSprintViewProps {
  clusters: LeadCluster[];
  focusedClusterKey?: string | null;
  onOpenLead: (leadId: string) => void;
  onGenerateBrief: (
    clusterKey: string,
    leadIds: string[]
  ) => Promise<ClusterBrief>;
}

export function ClusterSprintView({
  clusters,
  focusedClusterKey,
  onOpenLead,
  onGenerateBrief,
}: ClusterSprintViewProps) {
  const [briefs, setBriefs] = useState<Record<string, ClusterBrief>>({});
  const [loadingKey, setLoadingKey] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [errorByKey, setErrorByKey] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!focusedClusterKey) return;
    const el = document.getElementById(`cluster-${focusedClusterKey}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focusedClusterKey]);

  const handleCopyClusterLink = async (clusterKey: string) => {
    try {
      const url = `${window.location.origin}/?tab=sprint&cluster=${encodeURIComponent(clusterKey)}`;
      await navigator.clipboard.writeText(url);
      setCopiedKey(clusterKey);
      setTimeout(() => setCopiedKey(null), 1600);
    } catch {
      // Ignore clipboard errors
    }
  };

  const multiClusters = clusters.filter((c) => c.leads.length >= 2);
  const singleClusters = clusters.filter((c) => c.leads.length === 1);

  const handleGenerate = async (cluster: LeadCluster) => {
    setLoadingKey(cluster.clusterKey);
    setErrorByKey((prev) => {
      const next = { ...prev };
      delete next[cluster.clusterKey];
      return next;
    });
    try {
      const brief = await onGenerateBrief(
        cluster.clusterKey,
        cluster.leads.map((l) => l.id)
      );
      setBriefs((prev) => ({ ...prev, [cluster.clusterKey]: brief }));
    } catch (err) {
      setErrorByKey((prev) => ({
        ...prev,
        [cluster.clusterKey]:
          err instanceof Error ? err.message : "Failed to generate brief.",
      }));
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-canvas px-6 py-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="border-b border-line pb-4">
          <h1 className="text-lg font-semibold tracking-tight text-ink">
            Call sprint clusters
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Active Hot and Warm leads grouped by Location + Property Type so you
            can call similar segments back to back without switching context.
          </p>
        </div>

        {multiClusters.length === 0 ? (
          <div className="mt-6 rounded-md border border-line bg-surface p-6 text-sm text-ink-secondary">
            No multi-lead clusters yet. Add at least two Hot or Warm leads in
            the same area and property type to unlock a shared Call Sprint brief.
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {multiClusters.map((cluster) => {
              const brief = briefs[cluster.clusterKey];
              const isLoading = loadingKey === cluster.clusterKey;
              const err = errorByKey[cluster.clusterKey];

              return (
                <section
                  id={`cluster-${cluster.clusterKey}`}
                  key={cluster.clusterKey}
                  className={`rounded-md border bg-surface ${
                    focusedClusterKey === cluster.clusterKey
                      ? "border-accent ring-1 ring-accent/30"
                      : "border-line"
                  }`}
                >
                  <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3.5">
                    <div>
                      <h2 className="text-sm font-semibold text-ink">
                        {cluster.clusterKey}
                      </h2>
                      <p className="mt-0.5 font-mono text-[11px] text-ink-muted">
                        {cluster.leads.length} leads · {cluster.hotCount} hot ·{" "}
                        {cluster.warmCount} warm
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleCopyClusterLink(cluster.clusterKey)}
                        className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
                        title="Copy link to this cluster"
                      >
                        {copiedKey === cluster.clusterKey ? (
                          <Check className="h-3.5 w-3.5 text-accent" />
                        ) : (
                          <Link2 className="h-3.5 w-3.5" />
                        )}
                        <span className="hidden sm:inline">
                          {copiedKey === cluster.clusterKey ? "Copied" : "Copy link"}
                        </span>
                      </button>
                      <button
                        type="button"
                        disabled={isLoading}
                        onClick={() => handleGenerate(cluster)}
                        className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white transition hover:bg-accent-hover disabled:opacity-50"
                      >
                        {isLoading && (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        )}
                        {brief ? "Refresh sprint brief" : "Generate sprint brief"}
                      </button>
                    </div>
                  </div>

                  {/* Common tags */}
                  {cluster.commonObjectionTags.length > 0 && (
                    <div className="flex flex-wrap items-center gap-1.5 border-b border-line bg-canvas/50 px-5 py-2 text-[11px] text-ink-muted">
                      <span>Shared objections:</span>
                      {cluster.commonObjectionTags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded border border-line bg-surface px-1.5 py-0.5 text-ink-secondary"
                        >
                          {formatObjectionTag(tag)}
                        </span>
                      ))}
                    </div>
                  )}

                  {err && (
                    <p className="border-b border-line bg-[#FEF3F2] px-5 py-2 text-xs text-[#B42318]">
                      {err}
                    </p>
                  )}

                  {/* Generated shared brief */}
                  {brief && (
                    <div className="grid grid-cols-1 gap-4 border-b border-line bg-accent-soft/50 px-5 py-4 md:grid-cols-3">
                      <div>
                        <h3 className="text-xs font-semibold text-accent">
                          Pricing benchmarks
                        </h3>
                        <p className="mt-1 text-xs leading-relaxed text-ink">
                          {brief.pricingBenchmarks}
                        </p>
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-accent">
                          Common objections
                        </h3>
                        <ul className="mt-1 space-y-1 text-xs text-ink">
                          {brief.commonObjections.map((o, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-[#C2410C]" />
                              <span>{o}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-accent">
                          Talking points
                        </h3>
                        <ul className="mt-1 space-y-1 text-xs text-ink">
                          {brief.talkingPoints.map((tp, i) => (
                            <li key={i} className="flex items-start gap-1.5">
                              <span className="mt-1.5 h-1 w-1 shrink-0 rounded-full bg-accent" />
                              <span>{tp}</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    </div>
                  )}

                  {/* Sequential call queue inside cluster */}
                  <ul className="divide-y divide-line">
                    {cluster.leads.map((lead, idx) => (
                      <li
                        key={lead.id}
                        className="flex flex-wrap items-center justify-between gap-3 px-5 py-3"
                      >
                        <div className="flex min-w-0 items-center gap-3">
                          <span className="font-mono text-xs text-ink-muted">
                            {idx + 1}.
                          </span>
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="truncate text-sm font-medium text-ink">
                                {lead.name}
                              </span>
                              <PriorityBadge
                                tier={lead.priorityTier}
                                score={lead.priorityScore}
                              />
                            </div>
                            <p className="mt-0.5 truncate text-xs text-ink-secondary">
                              <span className="font-mono text-ink">
                                {lead.budget}
                              </span>
                              <span className="mx-1.5 text-line-strong">·</span>
                              {lead.buyingTimeline}
                              <span className="mx-1.5 text-line-strong">·</span>
                              {lead.recommendedNextAction}
                            </p>
                          </div>
                        </div>

                        <button
                          type="button"
                          onClick={() => onOpenLead(lead.id)}
                          className="inline-flex shrink-0 items-center gap-1 rounded border border-line px-2.5 py-1 text-xs font-medium text-ink transition hover:border-accent hover:text-accent"
                        >
                          Open brief
                          <ArrowRight className="h-3 w-3" />
                        </button>
                      </li>
                    ))}
                  </ul>
                </section>
              );
            })}
          </div>
        )}

        {/* Single-lead active segments */}
        {singleClusters.length > 0 && (
          <div className="mt-8">
            <h2 className="text-xs font-semibold text-ink-secondary">
              Single-lead active segments
            </h2>
            <div className="mt-2.5 grid grid-cols-1 gap-3 md:grid-cols-2">
              {singleClusters.map((cluster) => {
                const lead = cluster.leads[0];
                return (
                  <button
                    key={cluster.clusterKey}
                    type="button"
                    onClick={() => onOpenLead(lead.id)}
                    className="flex items-center justify-between gap-3 rounded-md border border-line bg-surface px-4 py-3 text-left transition hover:border-line-strong"
                  >
                    <div className="min-w-0">
                      <p className="text-xs font-semibold text-ink">
                        {cluster.clusterKey}
                      </p>
                      <p className="mt-0.5 truncate text-xs text-ink-secondary">
                        {lead.name} ·{" "}
                        <span className="font-mono text-ink">
                          {lead.budget}
                        </span>
                      </p>
                    </div>
                    <PriorityBadge
                      tier={lead.priorityTier}
                      score={lead.priorityScore}
                    />
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
