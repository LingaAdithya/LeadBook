"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Loader2, Plus, Search } from "lucide-react";
import type { ChatMessage, Lead, PriorityTier } from "@/lib/types";
import { LeadBrief } from "./LeadBrief";
import { LeadCopilot } from "./LeadCopilot";
import { LeadIntakeModal } from "./LeadIntakeModal";
import { PriorityBadge } from "./PriorityBadge";

type FilterTier = "All" | PriorityTier;

export function LeadDashboard() {
  const [leads, setLeads] = useState<Lead[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [filterTier, setFilterTier] = useState<FilterTier>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [mobileView, setMobileView] = useState<"brief" | "copilot">("brief");

  const [messagesByLead, setMessagesByLead] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const fetchLeads = useCallback(async () => {
    setLoadingLeads(true);
    setGlobalError(null);
    try {
      const res = await fetch("/api/leads");
      const data = await res.json();
      if (!res.ok) {
        setGlobalError(data.error || "Failed to load leads.");
        return;
      }
      const list = (data.leads || []) as Lead[];
      setLeads(list);
      setSelectedId((prev) =>
        prev && list.some((l) => l.id === prev) ? prev : list[0]?.id ?? null
      );
    } catch {
      setGlobalError(
        "Unable to connect to the server. Verify Supabase variables in .env.local."
      );
    } finally {
      setLoadingLeads(false);
    }
  }, []);

  useEffect(() => {
    fetchLeads();
  }, [fetchLeads]);

  useEffect(() => {
    if (!selectedId) return;
    if (messagesByLead[selectedId]) return;

    let cancelled = false;
    setLoadingMessages(true);
    setChatError(null);

    fetch(`/api/leads/${selectedId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load chat");
        if (!cancelled) {
          setMessagesByLead((prev) => ({
            ...prev,
            [selectedId]: (data.messages || []) as ChatMessage[],
          }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setChatError(
            err instanceof Error ? err.message : "Could not load chat history."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingMessages(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId, messagesByLead]);

  const handleSeedDemo = async () => {
    setSeeding(true);
    setGlobalError(null);
    try {
      const res = await fetch("/api/leads/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setGlobalError(data.error || "Could not load demo leads.");
        return;
      }
      const seededLeads = (data.leads || []) as Lead[];
      setLeads(seededLeads);
      setSelectedId(seededLeads[0]?.id ?? null);
    } catch {
      setGlobalError("Network error while loading demo leads.");
    } finally {
      setSeeding(false);
    }
  };

  const handleLeadCreated = (lead: Lead) => {
    setLeads((prev) =>
      [lead, ...prev].sort((a, b) => b.priorityScore - a.priorityScore)
    );
    setSelectedId(lead.id);
    setMessagesByLead((prev) => ({ ...prev, [lead.id]: [] }));
    setFilterTier("All");
    setMobileView("brief");
  };

  const handleDeleteLead = async (id: string) => {
    setDeleting(true);
    try {
      const res = await fetch(`/api/leads/${id}`, { method: "DELETE" });
      if (!res.ok) return;
      setLeads((prev) => {
        const next = prev.filter((l) => l.id !== id);
        if (selectedId === id) {
          setSelectedId(next[0]?.id ?? null);
        }
        return next;
      });
    } finally {
      setDeleting(false);
    }
  };

  const handleSendChat = async (text: string) => {
    if (!selectedId) return;
    setChatError(null);
    setSendingChat(true);
    setMobileView("copilot");

    try {
      const res = await fetch(`/api/leads/${selectedId}/chat`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: text }),
      });
      const data = await res.json();
      if (!res.ok) {
        setChatError(data.error || "Failed to send message.");
        return;
      }

      setMessagesByLead((prev) => ({
        ...prev,
        [selectedId]: [
          ...(prev[selectedId] || []),
          data.userMessage as ChatMessage,
          data.assistantMessage as ChatMessage,
        ],
      }));
    } catch {
      setChatError("Network error while contacting Groq.");
    } finally {
      setSendingChat(false);
    }
  };

  const filteredLeads = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return leads.filter((lead) => {
      const matchesTier =
        filterTier === "All" || lead.priorityTier === filterTier;
      const matchesSearch =
        !q ||
        lead.name.toLowerCase().includes(q) ||
        lead.location.toLowerCase().includes(q) ||
        lead.propertyRequirement.toLowerCase().includes(q) ||
        lead.budget.toLowerCase().includes(q);
      return matchesTier && matchesSearch;
    });
  }, [leads, filterTier, searchQuery]);

  const counts = useMemo(() => {
    return leads.reduce(
      (acc, l) => {
        acc.All += 1;
        acc[l.priorityTier] += 1;
        return acc;
      },
      { All: 0, Hot: 0, Warm: 0, Cold: 0 }
    );
  }, [leads]);

  const activeLead = useMemo(
    () => leads.find((l) => l.id === selectedId) ?? null,
    [leads, selectedId]
  );

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-canvas">
      {/* Top bar: restrained, no bloat */}
      <header className="flex h-12 shrink-0 items-center justify-between border-b border-line bg-surface px-4 lg:px-5">
        <div className="flex items-baseline gap-3">
          <span className="text-sm font-semibold tracking-tight text-ink">
            Leadbook
          </span>
          {leads.length > 0 && (
            <span className="hidden font-mono text-[11px] text-ink-muted sm:inline">
              {counts.Hot} hot · {counts.Warm} warm · {counts.Cold} cold
            </span>
          )}
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white transition hover:bg-accent-hover"
        >
          <Plus className="h-3.5 w-3.5" />
          New lead
        </button>
      </header>

      {globalError && (
        <div className="border-b border-[#FECDCA] bg-[#FEF3F2] px-4 py-2 text-xs text-[#B42318]">
          {globalError}
        </div>
      )}

      {/* Workspace */}
      <div className="flex flex-1 overflow-hidden">
        {/* Left pane: ranked lead queue */}
        <aside className="flex w-72 shrink-0 flex-col border-r border-line bg-canvas lg:w-80">
          <div className="border-b border-line bg-surface p-3">
            <div className="relative">
              <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-ink-muted" />
              <input
                type="text"
                placeholder="Filter by name, area, budget"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full rounded-md border border-line bg-canvas py-1.5 pl-8 pr-2.5 text-xs text-ink placeholder:text-ink-muted/70 focus:border-accent focus:bg-surface focus:outline-none"
              />
            </div>

            <div className="mt-2.5 flex gap-1">
              {(["All", "Hot", "Warm", "Cold"] as FilterTier[]).map((tier) => (
                <button
                  key={tier}
                  type="button"
                  onClick={() => setFilterTier(tier)}
                  className={`flex-1 rounded border px-1.5 py-1 text-[11px] font-medium transition ${
                    filterTier === tier
                      ? "border-ink bg-ink text-white"
                      : "border-transparent text-ink-secondary hover:bg-subtle hover:text-ink"
                  }`}
                >
                  {tier}
                  <span className="ml-1 font-mono opacity-70">
                    {counts[tier]}
                  </span>
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 overflow-y-auto">
            {loadingLeads ? (
              <div className="flex h-36 items-center justify-center gap-2 text-xs text-ink-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Loading leads...
              </div>
            ) : filteredLeads.length === 0 ? (
              <div className="p-5 text-center">
                <p className="text-xs text-ink-secondary">
                  {leads.length === 0
                    ? "No saved leads."
                    : "No matches for this filter."}
                </p>
                {leads.length === 0 && (
                  <button
                    type="button"
                    onClick={handleSeedDemo}
                    disabled={seeding}
                    className="mt-3 inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-3 py-1.5 text-xs font-medium text-ink transition hover:bg-subtle disabled:opacity-50"
                  >
                    {seeding && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    Load 6 sample leads
                  </button>
                )}
              </div>
            ) : (
              <ul className="divide-y divide-line">
                {filteredLeads.map((lead) => {
                  const isActive = lead.id === selectedId;
                  return (
                    <li key={lead.id}>
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedId(lead.id);
                          setChatError(null);
                        }}
                        className={`block w-full border-l-2 px-3.5 py-3 text-left transition ${
                          isActive
                            ? "border-l-accent bg-surface"
                            : "border-l-transparent bg-canvas hover:bg-subtle/60"
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <span className="truncate text-sm font-medium text-ink">
                            {lead.name}
                          </span>
                          <PriorityBadge
                            tier={lead.priorityTier}
                            score={lead.priorityScore}
                          />
                        </div>
                        <p className="mt-0.5 truncate text-xs text-ink-secondary">
                          {lead.location}
                        </p>
                        <div className="mt-1 flex items-center justify-between text-[11px] text-ink-muted">
                          <span className="truncate font-mono text-ink">
                            {lead.budget}
                          </span>
                          <span className="ml-2 shrink-0">
                            {lead.buyingTimeline}
                          </span>
                        </div>
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </aside>

        {/* Center + Right */}
        {activeLead ? (
          <main className="flex flex-1 flex-col overflow-hidden xl:flex-row">
            {/* Compact switcher below xl */}
            <div className="flex gap-1 border-b border-line bg-surface px-4 py-2 xl:hidden">
              <button
                type="button"
                onClick={() => setMobileView("brief")}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  mobileView === "brief"
                    ? "bg-ink text-white"
                    : "text-ink-secondary hover:bg-subtle"
                }`}
              >
                Brief
              </button>
              <button
                type="button"
                onClick={() => setMobileView("copilot")}
                className={`rounded-md px-3 py-1 text-xs font-medium transition ${
                  mobileView === "copilot"
                    ? "bg-ink text-white"
                    : "text-ink-secondary hover:bg-subtle"
                }`}
              >
                Follow-up assistant
              </button>
            </div>

            <section
              className={`min-w-0 flex-1 overflow-hidden ${
                mobileView === "brief" ? "block" : "hidden xl:block"
              }`}
            >
              <LeadBrief
                lead={activeLead}
                onAskCopilot={handleSendChat}
                onDelete={handleDeleteLead}
                deleting={deleting}
              />
            </section>

            <section
              className={`w-full shrink-0 border-l border-line xl:w-[340px] 2xl:w-[380px] ${
                mobileView === "copilot"
                  ? "flex-1 xl:flex-none"
                  : "hidden xl:block"
              }`}
            >
              <LeadCopilot
                lead={activeLead}
                messages={messagesByLead[activeLead.id] || []}
                loadingMessages={loadingMessages}
                sending={sendingChat}
                error={chatError}
                onSend={handleSendChat}
              />
            </section>
          </main>
        ) : (
          <main className="flex flex-1 flex-col items-center justify-center bg-surface p-8 text-center">
            <h2 className="text-base font-semibold text-ink">
              No leads in queue
            </h2>
            <p className="mt-1 max-w-sm text-sm text-ink-secondary">
              Add an inquiry to analyze and prioritize it, or load 6 sample
              leads into Supabase.
            </p>
            <div className="mt-4 flex flex-wrap justify-center gap-2">
              <button
                type="button"
                onClick={() => setIsModalOpen(true)}
                className="inline-flex items-center gap-1.5 rounded-md bg-accent px-4 py-2 text-xs font-medium text-white transition hover:bg-accent-hover"
              >
                <Plus className="h-3.5 w-3.5" />
                Add lead
              </button>
              <button
                type="button"
                onClick={handleSeedDemo}
                disabled={seeding}
                className="inline-flex items-center gap-1.5 rounded-md border border-line-strong bg-surface px-4 py-2 text-xs font-medium text-ink transition hover:bg-subtle disabled:opacity-50"
              >
                {seeding && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Load 6 sample leads
              </button>
            </div>
          </main>
        )}
      </div>

      <LeadIntakeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleLeadCreated}
      />
    </div>
  );
}
