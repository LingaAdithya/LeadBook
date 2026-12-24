"use client";

import { useState } from "react";
import { Check, ChevronDown, ChevronUp, Copy, Trash2 } from "lucide-react";
import type { Lead } from "@/lib/types";
import { ScoreBlock } from "./PriorityBadge";

interface LeadBriefProps {
  lead: Lead;
  onAskCopilot: (prompt: string) => void;
  onDelete: (id: string) => void;
  deleting: boolean;
}

export function LeadBrief({
  lead,
  onAskCopilot,
  onDelete,
  deleting,
}: LeadBriefProps) {
  const [copied, setCopied] = useState(false);
  const [showOriginal, setShowOriginal] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(lead.suggestedResponse);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  return (
    <div className="flex h-full flex-col overflow-y-auto bg-surface px-6 py-5 lg:px-8">
      {/* Header: scannable identity + single middot metadata line */}
      <div className="flex items-start justify-between gap-4 border-b border-line pb-4">
        <div className="flex items-start gap-3.5">
          <ScoreBlock score={lead.priorityScore} tier={lead.priorityTier} />
          <div className="min-w-0">
            <h1 className="text-xl font-semibold tracking-tight text-ink">
              {lead.name}
            </h1>
            <p className="mt-0.5 text-sm text-ink-secondary">
              {lead.urgencyReason}
            </p>
            <p className="mt-2 text-xs text-ink-muted">
              <span>{lead.location}</span>
              <span className="mx-1.5 text-line-strong">·</span>
              <span className="font-mono font-medium text-ink">
                {lead.budget}
              </span>
              <span className="mx-1.5 text-line-strong">·</span>
              <span>{lead.buyingTimeline}</span>
              <span className="mx-1.5 text-line-strong">·</span>
              <span>{lead.propertyRequirement}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => onDelete(lead.id)}
          disabled={deleting}
          className="inline-flex shrink-0 items-center gap-1.5 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink-muted transition hover:border-[#FECDCA] hover:bg-[#FEF3F2] hover:text-[#B42318] disabled:opacity-50"
          title="Delete lead"
        >
          <Trash2 className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Delete</span>
        </button>
      </div>

      {/* Next action */}
      <div className="mt-5 border-l-2 border-accent bg-accent-soft/60 px-4 py-3">
        <h2 className="text-xs font-semibold text-accent">
          Recommended next action
        </h2>
        <p className="mt-1 text-sm font-medium leading-snug text-ink">
          {lead.recommendedNextAction}
        </p>
      </div>

      {/* Summary & Intent */}
      <div className="mt-6 grid grid-cols-1 gap-6 border-b border-line pb-5 md:grid-cols-2">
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
      <div className="mt-5 grid grid-cols-1 gap-6 border-b border-line pb-5 md:grid-cols-2">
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

      {/* Suggested response */}
      <div className="mt-5">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-xs font-semibold text-ink-secondary">
            Suggested response
          </h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                onAskCopilot("Make my suggested reply more assertive and shorter.")
              }
              className="rounded-md border border-line px-2.5 py-1 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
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
        <p className="mt-2 whitespace-pre-wrap rounded-md border border-line bg-canvas p-4 text-sm leading-relaxed text-ink">
          {lead.suggestedResponse}
        </p>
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
