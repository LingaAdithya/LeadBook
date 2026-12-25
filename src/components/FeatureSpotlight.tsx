"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, X } from "lucide-react";

export type TourTab = "overview" | "queue" | "sprint" | "playbook";

export interface SpotlightStep {
  id: string;
  target: string;
  title: string;
  description: string;
  tab: TourTab;
}

export const SPOTLIGHT_STEPS: SpotlightStep[] = [
  {
    id: "overview",
    target: "nav-tabs",
    title: "Your sales workspace",
    description:
      "Switch between the Overview dashboard, ranked Queue, Call sprint batches, and Objection playbook. Every view syncs to the URL for easy bookmarking and sharing.",
    tab: "overview",
  },
  {
    id: "intake",
    target: "new-lead-btn",
    title: "Multi-channel lead intake",
    description:
      "Paste messy WhatsApp/email text for instant extraction, fill a structured form, or upload a portal CSV. Repeat inquiries automatically deduplicate into existing leads.",
    tab: "overview",
  },
  {
    id: "queue",
    target: "queue-sidebar",
    title: "Prioritized lead queue",
    description:
      "Leads are ranked 0–100 using hybrid deterministic + AI scoring. Scan Hot / Warm / Cold tiers, inline score bars, and Subtext flags in seconds.",
    tab: "queue",
  },
  {
    id: "brief",
    target: "lead-brief",
    title: "5-second lead brief & audit trail",
    description:
      "Review the circular score breakdown, Subtext Radar (ALIGNED / CAUTION / MISMATCH), objection battlecard, and copy-ready reply. Log a call note to re-score and update the audit trail.",
    tab: "queue",
  },
  {
    id: "assistant",
    target: "ask-assistant-btn",
    title: "On-demand RAG assistant",
    description:
      "Stays hidden until you click here. Retrieves the most relevant lead chunks and Playbook wins via PostgreSQL full-text + tag search for crisp call prep and reply rewrites.",
    tab: "queue",
  },
  {
    id: "sprint",
    target: "tab-sprint",
    title: "Call sprint clusters",
    description:
      "Groups active Hot and Warm leads by Location + Property Type so you can make back-to-back calls with a shared segment brief.",
    tab: "sprint",
  },
  {
    id: "playbook",
    target: "tab-playbook",
    title: "Objection playbook",
    description:
      "Tracks recurring objection tags across your pipeline. Save replies that worked as winning angles and reuse them on future leads.",
    tab: "playbook",
  },
  {
    id: "mcp",
    target: "mcp-btn",
    title: "MCP & inbound webhooks",
    description:
      "Generate scoped, revocable Bearer tokens to connect external AI agents via JSON-RPC MCP or push portal leads directly into the webhook.",
    tab: "overview",
  },
];

interface FeatureSpotlightProps {
  isOpen: boolean;
  stepIndex: number;
  onStepChange: (nextIndex: number) => void;
  onSwitchTab: (tab: TourTab) => void;
  onClose: () => void;
}

interface Rect {
  top: number;
  left: number;
  width: number;
  height: number;
}

export function FeatureSpotlight({
  isOpen,
  stepIndex,
  onStepChange,
  onSwitchTab,
  onClose,
}: FeatureSpotlightProps) {
  const [rect, setRect] = useState<Rect | null>(null);
  const step = SPOTLIGHT_STEPS[stepIndex];

  useEffect(() => {
    if (!isOpen || !step) return;
    onSwitchTab(step.tab);
  }, [isOpen, step, onSwitchTab]);

  useEffect(() => {
    if (!isOpen || !step) return;

    const measure = () => {
      const el = document.querySelector(
        `[data-tour="${step.target}"]`
      ) as HTMLElement | null;
      if (!el) {
        setRect(null);
        return;
      }
      const r = el.getBoundingClientRect();
      if (r.width === 0 || r.height === 0) {
        setRect(null);
        return;
      }
      const pad = 6;
      setRect({
        top: Math.max(4, r.top - pad),
        left: Math.max(4, r.left - pad),
        width: r.width + pad * 2,
        height: r.height + pad * 2,
      });
    };

    const t = window.setTimeout(measure, 90);
    window.addEventListener("resize", measure);
    return () => {
      window.clearTimeout(t);
      window.removeEventListener("resize", measure);
    };
  }, [isOpen, step]);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      if (e.key === "ArrowRight" && stepIndex < SPOTLIGHT_STEPS.length - 1) {
        onStepChange(stepIndex + 1);
      }
      if (e.key === "ArrowLeft" && stepIndex > 0) {
        onStepChange(stepIndex - 1);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [isOpen, stepIndex, onStepChange, onClose]);

  if (!isOpen || !step) return null;

  const isFirst = stepIndex === 0;
  const isLast = stepIndex === SPOTLIGHT_STEPS.length - 1;

  // Position tooltip smartly near bottom-right / bottom-center on mobile, or below/beside target on desktop
  const viewportW = typeof window !== "undefined" ? window.innerWidth : 1280;
  const viewportH = typeof window !== "undefined" ? window.innerHeight : 720;
  const cardWidth = Math.min(340, viewportW - 24);

  let cardStyle: React.CSSProperties = {
    bottom: 20,
    left: "50%",
    transform: "translateX(-50%)",
    width: cardWidth,
  };

  if (rect && viewportW >= 768) {
    const spaceBelow = viewportH - (rect.top + rect.height);
    const leftClamped = Math.max(
      16,
      Math.min(rect.left, viewportW - cardWidth - 16)
    );
    if (spaceBelow > 210) {
      cardStyle = {
        top: rect.top + rect.height + 12,
        left: leftClamped,
        width: cardWidth,
      };
    } else if (rect.top > 210) {
      cardStyle = {
        bottom: viewportH - rect.top + 12,
        left: leftClamped,
        width: cardWidth,
      };
    } else {
      cardStyle = {
        bottom: 24,
        right: 24,
        width: cardWidth,
      };
    }
  }

  return (
    <div className="fixed inset-0 z-[70]" role="dialog" aria-modal="true" aria-label={step.title}>
      {/* Clickable dimmer */}
      {!rect && (
        <div
          className="fixed inset-0 bg-ink/50"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Real spotlight cutout using large box-shadow */}
      {rect && (
        <div
          className="pointer-events-none fixed rounded-lg border-2 border-accent transition-all duration-200"
          style={{
            top: rect.top,
            left: rect.left,
            width: rect.width,
            height: rect.height,
            boxShadow: "0 0 0 9999px rgba(25, 28, 26, 0.52)",
          }}
        />
      )}

      {/* Floating explanation card */}
      <div
        className="fixed z-[71] rounded-lg border border-line bg-surface p-4 shadow-xl"
        style={cardStyle}
      >
        <div className="flex items-start justify-between gap-2">
          <div>
            <span className="font-mono text-[10px] font-medium text-accent">
              Step {stepIndex + 1} / {SPOTLIGHT_STEPS.length}
            </span>
            <h3 className="mt-0.5 text-sm font-semibold text-ink">
              {step.title}
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-ink-muted transition hover:bg-subtle hover:text-ink"
            aria-label="Close tour"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        </div>

        <p className="mt-2 text-xs leading-relaxed text-ink-secondary">
          {step.description}
        </p>

        {/* Progress dots */}
        <div className="mt-3 flex items-center gap-1">
          {SPOTLIGHT_STEPS.map((s, idx) => (
            <button
              key={s.id}
              type="button"
              onClick={() => onStepChange(idx)}
              className={`h-1.5 rounded-full transition-all ${
                idx === stepIndex
                  ? "w-4 bg-accent"
                  : "w-1.5 bg-line-strong hover:bg-ink-muted"
              }`}
              aria-label={`Go to step ${idx + 1}: ${s.title}`}
            />
          ))}
        </div>

        <div className="mt-3.5 flex items-center justify-between border-t border-line pt-3">
          <button
            type="button"
            onClick={onClose}
            className="text-[11px] font-medium text-ink-muted hover:text-ink"
          >
            Skip tour
          </button>
          <div className="flex items-center gap-1.5">
            {!isFirst && (
              <button
                type="button"
                onClick={() => onStepChange(stepIndex - 1)}
                className="inline-flex items-center gap-1 rounded border border-line px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-line-strong hover:text-ink"
              >
                <ArrowLeft className="h-3 w-3" />
                Back
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                if (isLast) onClose();
                else onStepChange(stepIndex + 1);
              }}
              className="inline-flex items-center gap-1 rounded bg-accent px-3 py-1 text-xs font-semibold text-white transition hover:bg-accent-hover"
            >
              {isLast ? "Done" : "Next"}
              {!isLast && <ArrowRight className="h-3 w-3" />}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
