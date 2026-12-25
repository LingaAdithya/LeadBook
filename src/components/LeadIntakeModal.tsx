"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Download, Loader2, Upload, X } from "lucide-react";
import type { CreateLeadInput, Lead, LeadUpdate } from "@/lib/types";

type IntakeTab = "paste" | "form" | "csv";

const SAMPLE_INQUIRY: CreateLeadInput = {
  name: "Karthik Nair",
  phone: "+91 98450 11223",
  email: "karthik.nair@example.com",
  source: "WhatsApp",
  location: "HSR Layout / Koramangala, Bengaluru",
  propertyRequirement: "3BHK semi-furnished apartment near park",
  budget: "₹1.8 Cr – ₹2.1 Cr",
  buyingTimeline: "Within 45 days",
  customerMessage:
    "Hi, we're moving out of our rented flat in Bellandur next month and want to buy a 3BHK in HSR Sector 2 or Koramangala 4th Block. Down payment is ready and loan eligibility is cleared. Looking for good cross-ventilation, a quiet lane, and walking distance to a park for our parents. A bit worried about water supply issues in summer and hidden builder charges.",
};

const SAMPLE_RAW_PASTE = `WhatsApp from Sneha Reddy (+91 99001 44556, sneha.reddy@example.com):
Hey! Saw your listing for Whitefield 3BHK. We need to move in within 30 days because my office shifted to ITPL. Budget around 1.6-1.8 Cr. Want 2 covered parking slots and good sunlight. Worried about society maintenance charges and water tanker dependency in summer.`;

const SAMPLE_CSV = `name,phone,email,location,requirement,budget,timeline,source,message
Vikram Rao,+91 98800 12345,vikram@example.com,"Whitefield, Bengaluru","3BHK Ready Apartment","1.5 Cr - 1.75 Cr","Within 45 days","99acres","Loan pre-approved with SBI. Want quiet gated society near Metro. Concerned about maintenance charges."
Neha Kulkarni,+91 97700 54321,neha@example.com,"Baner, Pune","2BHK Investment Flat","90L","3-6 months","Meta Ad","Looking strictly for rental yield near Balewadi High Street. Skeptical about RERA delays."
Samir Mehta,+91 96600 99887,samir@example.com,"Indiranagar, Bengaluru","3BHK Apartment","","Just browsing","Website","Just send brochure PDFs for now, not looking to talk on a call."`;

interface ImportReport {
  created: number;
  deduplicated: number;
  failed: number;
  truncated: boolean;
  totalInFile: number;
  results: Array<{
    name: string;
    status: "created" | "deduplicated" | "failed";
    score?: number;
    tier?: string;
    error?: string;
  }>;
}

interface LeadIntakeModalProps {
  isOpen: boolean;
  onClose: () => void;
  onCreated: (lead: Lead, meta?: { deduplicated?: boolean; update?: LeadUpdate }) => void;
  onBatchImported: (leads: Lead[]) => void;
}

const EMPTY_FORM: CreateLeadInput = {
  name: "",
  phone: "",
  email: "",
  source: "Manual",
  location: "",
  propertyRequirement: "",
  budget: "",
  buyingTimeline: "",
  customerMessage: "",
};

export function LeadIntakeModal({
  isOpen,
  onClose,
  onCreated,
  onBatchImported,
}: LeadIntakeModalProps) {
  const [tab, setTab] = useState<IntakeTab>("paste");
  const [form, setForm] = useState<CreateLeadInput>(EMPTY_FORM);
  const [rawPaste, setRawPaste] = useState("");
  const [extracting, setExtracting] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // CSV Import state
  const [csvText, setCsvText] = useState("");
  const [importing, setImporting] = useState(false);
  const [importReport, setImportReport] = useState<ImportReport | null>(null);

  if (!isOpen) return null;

  const updateField = <K extends keyof CreateLeadInput>(
    key: K,
    value: CreateLeadInput[K]
  ) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleExtract = async () => {
    if (rawPaste.trim().length < 10) {
      setError("Paste a short email, WhatsApp thread, or portal alert first.");
      return;
    }
    setError(null);
    setExtracting(true);
    try {
      const res = await fetch("/api/leads/extract", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ rawText: rawPaste }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not extract fields.");
        return;
      }
      setForm(data.extracted as CreateLeadInput);
      setTab("form");
    } catch {
      setError("Network error while extracting fields.");
    } finally {
      setExtracting(false);
    }
  };

  const handleSubmitForm = async (e: FormEvent) => {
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
        return;
      }

      onCreated(data.lead as Lead, {
        deduplicated: Boolean(data.deduplicated),
        update: data.update as LeadUpdate | undefined,
      });
      setForm(EMPTY_FORM);
      setRawPaste("");
      onClose();
    } catch {
      setError("Network error while contacting the server.");
    } finally {
      setSubmitting(false);
    }
  };

  const handleCsvFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setCsvText(String(reader.result || ""));
      setImportReport(null);
      setError(null);
    };
    reader.readAsText(file);
  };

  const handleDownloadSampleCsv = () => {
    const blob = new Blob([SAMPLE_CSV], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "leadbook-sample-leads.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleImportCsv = async () => {
    if (csvText.trim().length < 10) {
      setError("Upload or paste a CSV file with a header row first.");
      return;
    }
    setError(null);
    setImporting(true);
    setImportReport(null);
    try {
      const res = await fetch("/api/leads/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csvText }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "CSV import failed.");
        return;
      }
      setImportReport(data as ImportReport);
      if (Array.isArray(data.leads) && data.leads.length > 0) {
        onBatchImported(data.leads as Lead[]);
      }
    } catch {
      setError("Network error during CSV import.");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="flex max-h-[92vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-line bg-surface">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <h2 className="text-sm font-semibold text-ink">Add leads</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={submitting || extracting || importing}
            className="rounded p-1 text-ink-muted transition hover:bg-subtle hover:text-ink"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Mode tabs */}
        <div className="flex gap-1 border-b border-line bg-canvas px-5 py-2">
          {(
            [
              ["paste", "Quick paste"],
              ["form", "Form"],
              ["csv", "CSV import"],
            ] as Array<[IntakeTab, string]>
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setError(null);
              }}
              className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                tab === id
                  ? "bg-surface text-ink border border-line"
                  : "text-ink-secondary hover:text-ink border border-transparent"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4">
          {error && (
            <div className="mb-4 rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-xs text-[#B42318]">
              {error}
            </div>
          )}

          {/* TAB 1: Quick Paste Auto-Extract */}
          {tab === "paste" && (
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs text-ink-secondary">
                  Paste any raw WhatsApp thread, email, or portal alert. Missing
                  fields default safely to <span className="font-mono">Not specified</span>.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setRawPaste(SAMPLE_RAW_PASTE);
                    setError(null);
                  }}
                  className="shrink-0 rounded border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-line-strong hover:text-ink"
                >
                  Fill sample
                </button>
              </div>
              <textarea
                rows={7}
                value={rawPaste}
                onChange={(e) => setRawPaste(e.target.value)}
                placeholder="Paste raw inquiry here..."
                className="w-full resize-none rounded-md border border-line bg-surface px-3 py-2.5 text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
              />
              <div className="flex justify-end gap-2 border-t border-line pt-3">
                <button
                  type="button"
                  onClick={() => setTab("form")}
                  className="rounded-md px-3 py-2 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink"
                >
                  Enter manually
                </button>
                <button
                  type="button"
                  onClick={handleExtract}
                  disabled={extracting || rawPaste.trim().length < 10}
                  className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50"
                >
                  {extracting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {extracting ? "Extracting..." : "Extract & review"}
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: Structured Form */}
          {tab === "form" && (
            <form onSubmit={handleSubmitForm} className="space-y-3.5">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => {
                    setForm(SAMPLE_INQUIRY);
                    setError(null);
                  }}
                  className="rounded border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-line-strong hover:text-ink"
                >
                  Fill sample
                </button>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Name *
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
                    Source
                  </label>
                  <select
                    value={form.source}
                    onChange={(e) => updateField("source", e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink focus:border-accent focus:outline-none"
                  >
                    <option value="Manual">Manual</option>
                    <option value="WhatsApp">WhatsApp</option>
                    <option value="Portal">Portal (99acres / MagicBricks / Zillow)</option>
                    <option value="Email">Email</option>
                    <option value="Phone">Phone call</option>
                    <option value="Referral">Referral</option>
                  </select>
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Phone (optional, used to dedupe)
                  </label>
                  <input
                    type="text"
                    placeholder="+91 98450 11223"
                    value={form.phone}
                    onChange={(e) => updateField("phone", e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Email (optional, used to dedupe)
                  </label>
                  <input
                    type="email"
                    placeholder="buyer@example.com"
                    value={form.email}
                    onChange={(e) => updateField("email", e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Location
                  </label>
                  <input
                    type="text"
                    placeholder="Indiranagar, Bengaluru"
                    value={form.location}
                    onChange={(e) => updateField("location", e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Budget
                  </label>
                  <input
                    type="text"
                    placeholder="₹2.2 Cr – ₹2.5 Cr (or blank)"
                    value={form.budget}
                    onChange={(e) => updateField("budget", e.target.value)}
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Property requirement
                  </label>
                  <input
                    type="text"
                    placeholder="3BHK ready-to-move"
                    value={form.propertyRequirement}
                    onChange={(e) =>
                      updateField("propertyRequirement", e.target.value)
                    }
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
                  />
                </div>

                <div>
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Buying timeline
                  </label>
                  <input
                    type="text"
                    placeholder="Within 30 days (or blank)"
                    value={form.buyingTimeline}
                    onChange={(e) =>
                      updateField("buyingTimeline", e.target.value)
                    }
                    className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-ink-secondary">
                    Customer message *
                  </label>
                  <textarea
                    required
                    minLength={5}
                    rows={4}
                    placeholder="Paste inquiry email, WhatsApp thread, or call notes..."
                    value={form.customerMessage}
                    onChange={(e) =>
                      updateField("customerMessage", e.target.value)
                    }
                    className="w-full resize-none rounded-md border border-line bg-surface px-3 py-2 text-sm leading-relaxed text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
                  />
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 border-t border-line pt-3.5">
                <button
                  type="button"
                  onClick={onClose}
                  disabled={submitting}
                  className="rounded-md px-3.5 py-2 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
                >
                  {submitting && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {submitting ? "Analyzing..." : "Analyze & save"}
                </button>
              </div>
            </form>
          )}

          {/* TAB 3: Bulk CSV Import */}
          {tab === "csv" && (
            <div className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <p className="text-xs text-ink-secondary">
                  Upload portal exports (max 15 rows/batch). Matching phone/email
                  leads are automatically deduplicated into updates.
                </p>
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="inline-flex items-center gap-1 rounded border border-line bg-canvas px-2.5 py-1 text-xs font-medium text-ink-secondary hover:border-line-strong hover:text-ink"
                >
                  <Download className="h-3.5 w-3.5" />
                  Sample CSV
                </button>
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink hover:bg-subtle">
                  <Upload className="h-3.5 w-3.5" />
                  Choose CSV file
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFile}
                    className="hidden"
                  />
                </label>
                <button
                  type="button"
                  onClick={() => {
                    setCsvText(SAMPLE_CSV);
                    setImportReport(null);
                    setError(null);
                  }}
                  className="rounded-md border border-line bg-canvas px-2.5 py-1.5 text-xs font-medium text-ink-secondary hover:border-line-strong hover:text-ink"
                >
                  Load sample CSV
                </button>
              </div>

              <textarea
                rows={5}
                value={csvText}
                onChange={(e) => setCsvText(e.target.value)}
                placeholder="name,phone,email,location,requirement,budget,timeline,source,message"
                className="w-full resize-none rounded-md border border-line bg-canvas px-3 py-2 font-mono text-[11px] leading-relaxed text-ink placeholder:text-ink-muted/70 focus:border-accent focus:bg-surface focus:outline-none"
              />

              {importReport && (
                <div className="rounded-md border border-line bg-canvas p-3 text-xs">
                  <p className="font-mono font-medium text-ink">
                    {importReport.created} created ·{" "}
                    {importReport.deduplicated} deduplicated ·{" "}
                    {importReport.failed} failed
                    {importReport.truncated &&
                      ` (first 15 of ${importReport.totalInFile})`}
                  </p>
                  <ul className="mt-2 space-y-1">
                    {importReport.results.map((r, i) => (
                      <li
                        key={i}
                        className="flex items-center justify-between gap-2 text-[11px]"
                      >
                        <span className="truncate text-ink">{r.name}</span>
                        <span className="shrink-0 font-mono text-ink-secondary">
                          {r.status}
                          {typeof r.score === "number"
                            ? ` · ${r.tier} ${r.score}`
                            : ""}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="flex justify-end gap-2 border-t border-line pt-3">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded-md px-3.5 py-2 text-xs font-medium text-ink-secondary hover:bg-subtle hover:text-ink"
                >
                  Done
                </button>
                <button
                  type="button"
                  onClick={handleImportCsv}
                  disabled={importing || csvText.trim().length < 10}
                  className="inline-flex items-center gap-2 rounded-md bg-accent px-4 py-2 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:opacity-50"
                >
                  {importing && (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  )}
                  {importing ? "Importing & scoring..." : "Import CSV"}
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
