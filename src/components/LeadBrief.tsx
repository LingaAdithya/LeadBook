"use client";

import { useState, type FormEvent } from "react";
import {
  ArrowLeft,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Copy,
  Link2,
  Loader2,
  MessageSquare,
  Trash2,
} from "lucide-react";
import { formatObjectionTag, normalizeObjectionTag } from "@/lib/intelligence";
import type { Lead, LeadUpdate, ObjectionStat } from "@/lib/types";
import { ScoreBlock, SubtextBadge } from "./PriorityBadge";

interface LeadBriefProps {
  lead: Lead;
  updates: LeadUpdate[];
  loadingUpdates: boolean;
  objectionStats: ObjectionStat[];
  onAskCopilot: (prompt: string) => void;
  onOpenCopilot: () => void;
  onBackToQueue?: () => void;
  onPrevLead?: () => void;
  onNextLead?: () => void;
  leadPositionLabel?: string;
  onDelete: (id: string) => void;
  onLogUpdate: (note: string) => Promise<void>;
  onRewriteWithAngle: (objectionTag: string, angle: string) => Promise<void>;
  onSaveWinningAngle: (tag: string, text: string) => Promise<void>;
  deleting: boolean;
}

export function LeadBrief({
  lead,
  updates,
  loadingUpdates,
  objectionStats,
  onAskCopilot,
  onOpenCopilot,
  onBackToQueue,
  onPrevLead,
  onNextLead,
  leadPositionLabel,
  onDelete,
  onLogUpdate,
  onRewriteWithAngle,
  onSaveWinningAngle,
  deleting,
}: LeadBriefProps) {
  const [copied, setCopied] = useState(false);
  const [linkCopied, setLinkCopied] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);
  const [showBreakdown, setShowBreakdown] = useState(true);

  // Feature 1: Log update note
  const [updateNote, setUpdateNote] = useState("");
  const [loggingUpdate, setLoggingUpdate] = useState(false);
  const [updateError, setUpdateError] = useState<string | null>(null);

  // Feature 2: Rewrite & Mark Worked
  const [rewritingTag, setRewritingTag] = useState<string | null>(null);
  const [markingWorked, setMarkingWorked] = useState(false);
  const [selectedSaveTag, setSelectedSaveTag] = useState<string>("");
  const [savingAngle, setSavingAngle] = useState(false);
  const [savedFeedback, setSavedFeedback] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(lead.suggestedResponse);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleCopyLink = async () => {
    try {
      const url = `${window.location.origin}/?tab=queue&lead=${encodeURIComponent(lead.id)}`;
      await navigator.clipboard.writeText(url);
      setLinkCopied(true);
      setTimeout(() => setLinkCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSubmitUpdate = async (e: FormEvent) => {
    e.preventDefault();
    const trimmed = updateNote.trim();
    if (trimmed.length < 5 || loggingUpdate) return;
    setUpdateError(null);
    setLoggingUpdate(true);
    try {
      await onLogUpdate(trimmed);
      setUpdateNote("");
    } catch (err) {
      setUpdateError(
        err instanceof Error ? err.message : "Could not log update."
      );
    } finally {
      setLoggingUpdate(false);
    }
  };

  const handleRewrite = async (tag: string, angle: string) => {
    setRewritingTag(tag);
    try {
      await onRewriteWithAngle(tag, angle);
    } finally {
      setRewritingTag(null);
    }
  };

  const handleMarkWorked = async () => {
    const tag =
      selectedSaveTag || lead.objectionTags[0] || "general-objection";
    setSavingAngle(true);
    try {
      await onSaveWinningAngle(tag, lead.suggestedResponse);
      setSavedFeedback(true);
      setMarkingWorked(false);
      setTimeout(() => setSavedFeedback(false), 2200);
    } finally {
      setSavingAngle(false);
    }
  };

  const statsByTag = new Map(objectionStats.map((s) => [s.tag, s]));

  const subtextFrame =
    lead.subtextSignal.status === "MISMATCH"
      ? "border-[#FECDCA] bg-[#FEF3F2]/60"
      : lead.subtextSignal.status === "CAUTION"
        ? "border-[#FED7AA] bg-[#FFF7ED]/60"
        : "border-line bg-canvas/70";

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-surface px-4 py-4 sm:px-6 sm:py-5 lg:px-8">
      {/* Compact navigation strip: mobile back + sequential prev/next + primary actions */}
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 border-b border-line pb-3">
        <div className="flex items-center gap-2">
          {onBackToQueue && (
            <button
              type="button"
              onClick={onBackToQueue}
              className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink md:hidden"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Queue
            </button>
          )}
          <div className="flex items-center gap-1">
            <button
              type="button"
              onClick={onPrevLead}
              disabled={!onPrevLead}
              className="rounded border border-line p-1 text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:opacity-35"
              title="Previous lead"
              aria-label="Previous lead"
            >
              <ChevronLeft className="h-3.5 w-3.5" />
            </button>
            <button
              type="button"
              onClick={onNextLead}
              disabled={!onNextLead}
              className="rounded border border-line p-1 text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:opacity-35"
              title="Next lead"
              aria-label="Next lead"
            >
              <ChevronRight className="h-3.5 w-3.5" />
            </button>
            {leadPositionLabel && (
              <span className="ml-1 font-mono text-[11px] text-ink-muted">
                {leadPositionLabel}
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={handleCopyLink}
            className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
            title="Copy direct link to this lead"
          >
            {linkCopied ? (
              <Check className="h-3.5 w-3.5 text-accent" />
            ) : (
              <Link2 className="h-3.5 w-3.5" />
            )}
            <span className="hidden sm:inline">
              {linkCopied ? "Copied" : "Copy link"}
            </span>
          </button>
          <button
            type="button"
            data-tour="ask-assistant-btn"
            onClick={onOpenCopilot}
            className="inline-flex items-center gap-1.5 rounded-md border border-[#C6DFD3] bg-[#EAF2EE] px-2.5 py-1.5 text-xs font-medium text-accent transition hover:bg-[#dcebe4]"
          >
            <MessageSquare className="h-3.5 w-3.5" />
            Ask assistant
          </button>
          <button
            type="button"
            onClick={() => onDelete(lead.id)}
            disabled={deleting}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line px-2 py-1.5 text-xs font-medium text-ink-muted transition hover:border-[#FECDCA] hover:bg-[#FEF3F2] hover:text-[#B42318] disabled:opacity-50"
            title="Delete lead"
            aria-label="Delete lead"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Delete</span>
          </button>
        </div>
      </div>

      {/* Header: scannable identity + single middot metadata line */}
      <div className="flex items-start gap-3.5 border-b border-line pb-4">
        <ScoreBlock score={lead.priorityScore} tier={lead.priorityTier} />
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h1 className="text-lg font-semibold tracking-tight text-ink sm:text-xl">
              {lead.name}
            </h1>
            <SubtextBadge status={lead.subtextSignal.status} />
          </div>
          <p className="mt-0.5 text-sm text-ink-secondary">
            {lead.urgencyReason}
          </p>
          <p className="mt-2 flex flex-wrap items-center gap-x-1.5 gap-y-0.5 text-xs text-ink-muted">
            <span>{lead.location}</span>
            <span className="text-line-strong">·</span>
            <span className="font-mono font-medium text-ink">
              {lead.budget}
            </span>
            <span className="text-line-strong">·</span>
            <span>{lead.buyingTimeline}</span>
            <span className="text-line-strong">·</span>
            <span>{lead.clusterKey}</span>
            {lead.source && (
              <>
                <span className="text-line-strong">·</span>
                <span>{lead.source}</span>
              </>
            )}
          </p>
          {(lead.phone || lead.email) && (
            <p className="mt-1 flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-ink-secondary">
              {lead.phone && <span>{lead.phone}</span>}
              {lead.email && <span>{lead.email}</span>}
            </p>
          )}
        </div>
      </div>

      {/* Next action */}
      <div className="mt-4 border-l-2 border-accent bg-accent-soft/60 px-4 py-3">
        <h2 className="text-xs font-semibold text-accent">
          Recommended next action
        </h2>
        <p className="mt-1 text-sm font-medium leading-snug text-ink">
          {lead.recommendedNextAction}
        </p>
      </div>

      {/* Feature 3: Ghosting / Contradiction Radar */}
      <div className={`mt-4 rounded-md border px-4 py-3 ${subtextFrame}`}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-ink-secondary">
            Subtext radar
          </h2>
          <SubtextBadge status={lead.subtextSignal.status} />
        </div>
        <p className="mt-1.5 text-sm font-medium text-ink">
          {lead.subtextSignal.verdict ||
            "Messaging aligns with stated details."}
        </p>
        {(lead.subtextSignal.stated || lead.subtextSignal.observed) && (
          <div className="mt-2 grid grid-cols-1 gap-2 border-t border-line/70 pt-2 text-xs text-ink-secondary md:grid-cols-2">
            <div>
              <span className="font-semibold text-ink">Stated: </span>
              {lead.subtextSignal.stated || "—"}
            </div>
            <div>
              <span className="font-semibold text-ink">Observed: </span>
              {lead.subtextSignal.observed || "—"}
            </div>
          </div>
        )}
      </div>

      {/* Feature 1: Explainable Score Breakdown */}
      {lead.scoreBreakdown.length > 0 && (
        <div className="mt-4 rounded-md border border-line bg-canvas/40">
          <button
            type="button"
            onClick={() => setShowBreakdown((v) => !v)}
            className="flex w-full items-center justify-between px-4 py-2.5 text-left text-xs font-semibold text-ink-secondary hover:text-ink"
          >
            <span>
              Score breakdown{" "}
              <span className="ml-1 font-mono font-normal text-ink-muted">
                {lead.priorityScore}/100
              </span>
            </span>
            {showBreakdown ? (
              <ChevronUp className="h-3.5 w-3.5 text-ink-muted" />
            ) : (
              <ChevronDown className="h-3.5 w-3.5 text-ink-muted" />
            )}
          </button>
          {showBreakdown && (
            <div className="grid grid-cols-1 gap-3 border-t border-line px-4 py-3 md:grid-cols-2">
              {lead.scoreBreakdown.map((factor) => {
                const pct = Math.max(
                  0,
                  Math.min(100, (factor.score / factor.maxScore) * 100)
                );
                return (
                  <div key={factor.key}>
                    <div className="flex items-baseline justify-between text-xs">
                      <span className="font-medium text-ink">
                        {factor.label}
                      </span>
                      <span className="font-mono text-[11px] tabular-nums text-ink-secondary">
                        {factor.score}/{factor.maxScore}
                      </span>
                    </div>
                    <div className="mt-1 h-1.5 w-full overflow-hidden rounded-sm bg-line">
                      <div
                        className="h-full bg-accent transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <p className="mt-1 text-[11px] leading-snug text-ink-muted">
                      {factor.reason}
                    </p>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Summary & Intent */}
      <div className="mt-5 grid grid-cols-1 gap-6 border-b border-line pb-4 md:grid-cols-2">
        <div>
          <h2 className="text-xs font-semibold text-ink-secondary">Summary</h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink">
            {lead.summary}
          </p>
        </div>
        <div>
          <h2 className="text-xs font-semibold text-ink-secondary">
            Customer intent
          </h2>
          <p className="mt-1.5 text-sm leading-relaxed text-ink">
            {lead.customerIntent}
          </p>
        </div>
      </div>

      {/* Requirements & Objections */}
      <div className="mt-4 grid grid-cols-1 gap-6 border-b border-line pb-4 md:grid-cols-2">
        <div>
          <h2 className="text-xs font-semibold text-ink-secondary">
            Key requirements
          </h2>
          <ul className="mt-2 space-y-1.5">
            {lead.keyRequirements.map((req, idx) => (
              <li
                key={idx}
                className="flex items-start gap-2 text-sm text-ink"
              >
                <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-accent" />
                <span>{req}</span>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="text-xs font-semibold text-[#9A3412]">
            Objections and concerns
          </h2>
          {lead.objections.length > 0 ? (
            <ul className="mt-2 space-y-1.5">
              {lead.objections.map((obj, idx) => (
                <li
                  key={idx}
                  className="flex items-start gap-2 text-sm text-ink"
                >
                  <span className="mt-2 h-1 w-1 shrink-0 rounded-full bg-[#C2410C]" />
                  <span>{obj}</span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="mt-2 text-sm text-ink-muted">
              None raised in this inquiry.
            </p>
          )}
        </div>
      </div>

      {/* Feature 2: Micro-Battlecard (Cross-Lead Objection Patterns) */}
      {lead.objectionTags.length > 0 && (
        <div className="mt-4 border-b border-line pb-4">
          <h2 className="text-xs font-semibold text-ink-secondary">
            Objection micro-battlecard
          </h2>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {lead.objectionTags.map((rawTag) => {
              const tag = normalizeObjectionTag(rawTag);
              const stat = statsByTag.get(tag);
              const savedAngle = stat?.winningAngles[0]?.winningAngle;
              const angleToUse =
                savedAngle || stat?.defaultCounterFrame || "";
              const isRewriting = rewritingTag === tag;

              return (
                <div
                  key={tag}
                  className="rounded-md border border-line bg-canvas/50 p-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-ink">
                      {formatObjectionTag(tag)}
                    </span>
                    <span className="font-mono text-[10px] text-ink-muted">
                      {stat ? `${stat.count} lead${stat.count === 1 ? "" : "s"}` : "1 lead"}
                    </span>
                  </div>
                  <p className="mt-1.5 text-xs leading-relaxed text-ink-secondary">
                    {savedAngle && (
                      <span className="mr-1 font-semibold text-accent">
                        Saved win:
                      </span>
                    )}
                    {angleToUse || "Address directly with concrete comparison."}
                  </p>
                  {angleToUse && (
                    <button
                      type="button"
                      disabled={isRewriting}
                      onClick={() => handleRewrite(tag, angleToUse)}
                      className="mt-2 inline-flex items-center gap-1 rounded border border-line-strong bg-surface px-2 py-1 text-[11px] font-medium text-ink transition hover:border-accent hover:text-accent disabled:opacity-50"
                    >
                      {isRewriting && (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      )}
                      {isRewriting
                        ? "Rewriting..."
                        : "Rewrite reply with angle"}
                    </button>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Suggested response */}
      <div className="mt-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-ink-secondary">
            Suggested response
          </h2>
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSelectedSaveTag(
                  lead.objectionTags[0] || "general-objection"
                );
                setMarkingWorked((v) => !v);
              }}
              className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1 text-xs font-medium text-ink-secondary transition hover:border-accent hover:text-accent"
            >
              <BookmarkCheck className="h-3.5 w-3.5" />
              {savedFeedback ? "Saved to playbook" : "Mark worked"}
            </button>
            <button
              type="button"
              onClick={() =>
                onAskCopilot(
                  "Make my suggested reply more assertive and shorter."
                )
              }
              className="rounded-md border border-line px-2 py-1 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
            >
              Make assertive
            </button>
            <button
              type="button"
              onClick={handleCopy}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-2.5 py-1 text-xs font-medium text-white transition hover:bg-accent-hover"
            >
              {copied ? (
                <>
                  <Check className="h-3.5 w-3.5" />
                  Copied
                </>
              ) : (
                <>
                  <Copy className="h-3.5 w-3.5" />
                  Copy reply
                </>
              )}
            </button>
          </div>
        </div>

        {markingWorked && (
          <div className="mt-2 flex flex-wrap items-center gap-2 rounded-md border border-line bg-canvas p-2.5 text-xs">
            <span className="text-ink-secondary">Save under tag:</span>
            <select
              value={selectedSaveTag}
              onChange={(e) => setSelectedSaveTag(e.target.value)}
              className="rounded border border-line bg-surface px-2 py-1 text-xs text-ink focus:border-accent focus:outline-none"
            >
              {(lead.objectionTags.length > 0
                ? lead.objectionTags
                : ["general-objection"]
              ).map((tag) => (
                <option key={tag} value={tag}>
                  {formatObjectionTag(tag)}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={savingAngle}
              onClick={handleMarkWorked}
              className="inline-flex items-center gap-1 rounded bg-accent px-2.5 py-1 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
            >
              {savingAngle && <Loader2 className="h-3 w-3 animate-spin" />}
              Save winning angle
            </button>
          </div>
        )}

        <p className="mt-2 whitespace-pre-wrap rounded-md border border-line bg-canvas p-4 text-sm leading-relaxed text-ink">
          {lead.suggestedResponse}
        </p>
      </div>

      {/* Feature 1: Log Call Note / Update & Audit Trail */}
      <div className="mt-5 border-t border-line pt-4">
        <h2 className="text-xs font-semibold text-ink-secondary">
          Log call note &amp; re-score
        </h2>
        <form onSubmit={handleSubmitUpdate} className="mt-2 flex flex-col gap-2 sm:flex-row">
          <input
            type="text"
            value={updateNote}
            onChange={(e) => setUpdateNote(e.target.value)}
            placeholder="e.g. Picked up, likes the 3BHK, waiting on loan sanction, call Friday"
            className="flex-1 rounded-md border border-line bg-surface px-3 py-2 text-xs text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
          />
          <button
            type="submit"
            disabled={updateNote.trim().length < 5 || loggingUpdate}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-md bg-ink px-3.5 py-2 text-xs font-medium text-white transition hover:bg-ink/90 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {loggingUpdate && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
            {loggingUpdate ? "Re-scoring..." : "Update"}
          </button>
        </form>
        {updateError && (
          <p className="mt-1.5 text-xs text-[#B42318]">{updateError}</p>
        )}

        <div className="mt-3">
          <p className="text-[11px] font-medium text-ink-muted">
            Score audit trail
          </p>
          {loadingUpdates ? (
            <p className="mt-1.5 text-xs text-ink-muted">Loading history...</p>
          ) : updates.length === 0 ? (
            <p className="mt-1 text-xs text-ink-muted">
              No updates logged yet. Add a call note above to re-evaluate.
            </p>
          ) : (
            <ul className="mt-2 space-y-2">
              {updates.map((u) => {
                const deltaColor =
                  u.delta > 0
                    ? "text-[#1B4D3E]"
                    : u.delta < 0
                      ? "text-[#B42318]"
                      : "text-ink-muted";
                const deltaText =
                  u.delta > 0 ? `+${u.delta}` : `${u.delta}`;
                return (
                  <li
                    key={u.id}
                    className="rounded-md border border-line bg-canvas/50 px-3 py-2 text-xs"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-mono text-[11px] text-ink">
                        {u.previousScore} → {u.newScore}{" "}
                        <span className={`font-semibold ${deltaColor}`}>
                          ({deltaText})
                        </span>
                        {u.previousTier !== u.newTier && (
                          <span className="ml-1.5 font-sans text-ink-secondary">
                            {u.previousTier} → {u.newTier}
                          </span>
                        )}
                      </span>
                      <span className="font-mono text-[10px] text-ink-muted">
                        {new Date(u.createdAt).toLocaleString(undefined, {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p className="mt-1 text-ink">{u.note}</p>
                    <p className="mt-0.5 text-[11px] text-ink-secondary">
                      {u.reason}
                    </p>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>

      {/* Collapsible original inquiry */}
      <div className="mt-5 border-t border-line pt-3">
        <button
          type="button"
          onClick={() => setShowOriginal((prev) => !prev)}
          className="flex w-full items-center justify-between py-1 text-left text-xs font-medium text-ink-muted transition hover:text-ink"
        >
          <span>Original customer message</span>
          {showOriginal ? (
            <ChevronUp className="h-3.5 w-3.5" />
          ) : (
            <ChevronDown className="h-3.5 w-3.5" />
          )}
        </button>
        {showOriginal && (
          <p className="mt-2 whitespace-pre-wrap border-l border-line-strong pl-3 text-sm leading-relaxed text-ink-secondary">
            {lead.customerMessage}
          </p>
        )}
      </div>
    </div>
  );
}
