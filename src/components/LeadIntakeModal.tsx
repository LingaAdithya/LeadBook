"use client";

import { useState, type FormEvent } from "react";
import { Loader2, X } from "lucide-react";
import type { CreateLeadInput, Lead } from "@/lib/types";

const SAMPLE_INQUIRY: CreateLeadInput = {
  name: "Karthik Nair",
  location: "HSR Layout / Koramangala, Bengaluru",
  propertyRequirement: "3BHK semi-furnished apartment near park",
  budget: "₹1.8 Cr – ₹2.1 Cr",
  buyingTimeline: "Within 45 days",
  customerMessage:
    "Hi, we're moving out of our rented flat in Bellandur next month and want to buy a 3BHK in HSR Sector 2 or Koramangala 4th Block. Down payment is ready and loan eligibility is cleared. Looking for good cross-ventilation, a quiet lane, and walking distance to a park for our parents. A bit worried about water supply issues in summer and hidden builder charges.",
};

interface LeadIntakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (lead: Lead) => void;
}

export function LeadIntakeModal({
  isOpen,
  onClose,
  onCreated,
}: LeadIntakeModalProps) {
  const [form, setForm] = useState<CreateLeadInput>({
    name: "",
    location: "",
    propertyRequirement: "",
    budget: "",
    buyingTimeline: "",
    customerMessage: "",
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      const res = await fetch("/api/leads", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Could not analyze lead. Check inputs.");
        setSubmitting(false);
        return;
      }

      onCreated(data.lead as Lead);
      setForm({
        name: "",
        location: "",
        propertyRequirement: "",
        budget: "",
        buyingTimeline: "",
        customerMessage: "",
      });
      onClose();
    } catch {
      setError("Network error while contacting the server.");
    } finally {
      setSubmitting(false);
    }
  };

  const updateField = <K extends keyof CreateLeadInput>(
    key: K,
    value: CreateLeadInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold text-ink">New lead</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                setForm(SAMPLE_INQUIRY);
                setError(null);
              }}
              className="rounded border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
            >
              Fill sample
            </button>
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded p-1 text-ink-muted transition hover:bg-subtle hover:text-ink"
              aria-label="Close modal"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="flex flex-1 flex-col overflow-y-auto px-5 py-4"
        >
          {error && (
            <div className="mb-4 rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-xs text-[#B42318]">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-3.5 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Name
              </label>
              <input
                type="text"
                required
                placeholder="Priya Menon"
                value={form.name}
                onChange={(e) => updateField("name", e.target.value)}
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Location
              </label>
              <input
                type="text"
                required
                placeholder="Indiranagar, Bengaluru"
                value={form.location}
                onChange={(e) => updateField("location", e.target.value)}
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Property requirement
              </label>
              <input
                type="text"
                required
                placeholder="3BHK ready-to-move apartment with 2 covered parking slots"
                value={form.propertyRequirement}
                onChange={(e) =>
                  updateField("propertyRequirement", e.target.value)
                }
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Budget
              </label>
              <input
                type="text"
                required
                placeholder="₹2.2 Cr – ₹2.5 Cr"
                value={form.budget}
                onChange={(e) => updateField("budget", e.target.value)}
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Buying timeline
              </label>
              <input
                type="text"
                required
                placeholder="Within 30 days"
                value={form.buyingTimeline}
                onChange={(e) => updateField("buyingTimeline", e.target.value)}
                className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="mb-1 block text-xs font-medium text-ink-secondary">
                Customer message
              </label>
              <textarea
                required
                minLength={10}
                rows={5}
                placeholder="Paste inquiry email, WhatsApp thread, or call notes..."
                value={form.customerMessage}
                onChange={(e) => updateField("customerMessage", e.target.value)}
                className="w-full resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
              />
            </div>
          </div>

          <div className="mt-5 flex items-center justify-end gap-2 border-t border-line pt-3.5">
            <button
              type="button"
              onClick={onClose}
              disabled={submitting}
              className="rounded-md px-3.5 py-2 text-xs font-medium text-ink-secondary transition hover:bg-subtle hover:text-ink"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  Analyzing...
                </>
              ) : (
                "Analyze & save"
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
