"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Link2, Loader2 } from "lucide-react";
import { normalizeObjectionTag } from "@/lib/intelligence";
import type { ObjectionStat } from "@/lib/types";

interface PlaybookViewProps {
  stats: ObjectionStat[];
  focusedTag?: string | null;
  onSaveWinningAngle: (tag: string, text: string) => Promise<void>;
  onOpenLead: (leadId: string) => void;
}

export function PlaybookView({
  stats,
  focusedTag,
  onSaveWinningAngle,
  onOpenLead,
}: PlaybookViewProps) {
  const [newTag, setNewTag] = useState("");
  const [newAngle, setNewAngle] = useState("");
  const [saving, setSaving] = useState(false);
  const [copiedTag, setCopiedTag] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!focusedTag) return;
    const el = document.getElementById(`playbook-${focusedTag}`);
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [focusedTag]);

  const handleCopyTagLink = async (tag: string) => {
    try {
      const url = `${window.location.origin}/?tab=playbook&tag=${encodeURIComponent(tag)}`;
      await navigator.clipboard.writeText(url);
      setCopiedTag(tag);
      setTimeout(() => setCopiedTag(null), 1600);
    } catch {
      // Ignore clipboard errors
    }
  };

  const handleAdd = async (e: FormEvent) => {
    e.preventDefault();
    const tag = normalizeObjectionTag(newTag);
    if (!tag || newAngle.trim().length < 10) return;
    setSaving(true);
    setError(null);
    try {
      await onSaveWinningAngle(tag, newAngle.trim());
      setNewTag("");
      setNewAngle("");
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Could not save winning angle."
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto bg-canvas px-6 py-6 lg:px-10">
      <div className="mx-auto max-w-5xl">
        <div className="border-b border-line pb-4">
          <h1 className="text-lg font-semibold tracking-tight text-ink">
            Objection playbook
          </h1>
          <p className="mt-1 text-sm text-ink-secondary">
            Cross-lead friction patterns ranked by frequency, paired with saved
            winning angles that worked with previous buyers.
          </p>
        </div>

        {/* Add winning angle manually */}
        <form
          onSubmit={handleAdd}
          className="mt-5 rounded-md border border-line bg-surface p-4"
        >
          <h2 className="text-xs font-semibold text-ink-secondary">
            Add winning angle
          </h2>
          <div className="mt-2.5 grid grid-cols-1 gap-2.5 sm:grid-cols-3">
            <input
              type="text"
              placeholder="Objection tag (e.g. high-maintenance-fees)"
              value={newTag}
              onChange={(e) => setNewTag(e.target.value)}
              className="rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted/70 focus:border-accent focus:bg-surface focus:outline-none"
            />
            <input
              type="text"
              placeholder="Counter-frame or reply that moved the deal forward..."
              value={newAngle}
              onChange={(e) => setNewAngle(e.target.value)}
              className="rounded-md border border-line bg-canvas px-3 py-2 text-xs text-ink placeholder:text-ink-muted/70 focus:border-accent focus:bg-surface focus:outline-none sm:col-span-2"
            />
          </div>
          {error && <p className="mt-2 text-xs text-[#B42318]">{error}</p>}
          <div className="mt-2.5 flex justify-end">
            <button
              type="submit"
              disabled={!newTag.trim() || newAngle.trim().length < 10 || saving}
              className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3.5 py-1.5 text-xs font-medium text-white transition hover:bg-accent-hover disabled:opacity-40"
            >
              {saving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Save angle
            </button>
          </div>
        </form>

        {/* Frequency table / cards */}
        {stats.length === 0 ? (
          <div className="mt-6 rounded-md border border-line bg-surface p-6 text-sm text-ink-secondary">
            No objection tags extracted yet. Load sample leads or add a new lead
            to build your playbook automatically.
          </div>
        ) : (
          <div className="mt-6 space-y-3">
            {stats.map((stat) => (
              <section
                id={`playbook-${stat.tag}`}
                key={stat.tag}
                className={`rounded-md border bg-surface p-4 ${
                  focusedTag === stat.tag
                    ? "border-accent ring-1 ring-accent/30"
                    : "border-line"
                }`}
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-semibold text-ink">
                      {stat.label}
                    </h2>
                    <p className="font-mono text-[11px] text-ink-muted">
                      {stat.tag}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 font-mono text-xs">
                    <span className="rounded border border-line bg-canvas px-2 py-0.5 text-ink">
                      {stat.count} active lead{stat.count === 1 ? "" : "s"}
                    </span>
                    <span className="rounded border border-[#C6DFD3] bg-[#EAF2EE] px-2 py-0.5 text-accent">
                      {stat.winningAngles.length} saved win
                      {stat.winningAngles.length === 1 ? "" : "s"}
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopyTagLink(stat.tag)}
                      className="inline-flex items-center gap-1 rounded border border-line px-2 py-0.5 font-sans text-[11px] font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
                      title="Copy link to this objection"
                    >
                      {copiedTag === stat.tag ? (
                        <Check className="h-3 w-3 text-accent" />
                      ) : (
                        <Link2 className="h-3 w-3" />
                      )}
                      {copiedTag === stat.tag ? "Copied" : "Link"}
                    </button>
                  </div>
                </div>

                {/* Linked leads */}
                {stat.leadNames.length > 0 && (
                  <div className="mt-2.5 flex flex-wrap items-center gap-1.5 text-[11px]">
                    <span className="text-ink-muted">Seen in:</span>
                    {stat.leadIds.map((id, idx) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => onOpenLead(id)}
                        className="rounded border border-line px-1.5 py-0.5 text-ink-secondary transition hover:border-accent hover:text-accent"
                      >
                        {stat.leadNames[idx]}
                      </button>
                    ))}
                  </div>
                )}

                {/* Saved winning angles */}
                {stat.winningAngles.length > 0 ? (
                  <ul className="mt-3 space-y-2">
                    {stat.winningAngles.map((entry) => (
                      <li
                        key={entry.id}
                        className="border-l-2 border-accent bg-accent-soft/50 px-3 py-2 text-xs leading-relaxed text-ink"
                      >
                        <span className="font-semibold text-accent">
                          Winning angle:{" "}
                        </span>
                        {entry.winningAngle}
                      </li>
                    ))}
                  </ul>
                ) : (
                  <p className="mt-3 border-l-2 border-line-strong pl-3 text-xs leading-relaxed text-ink-secondary">
                    <span className="font-medium text-ink">
                      Default counter-frame:{" "}
                    </span>
                    {stat.defaultCounterFrame}
                  </p>
                )}
              </section>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
