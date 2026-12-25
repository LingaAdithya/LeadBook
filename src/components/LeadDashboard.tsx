"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { HelpCircle, KeyRound, Loader2, LogOut, Plus, Search } from "lucide-react";
import { buildLeadClusters, computeObjectionStats } from "@/lib/intelligence";
import type {
  ChatMessage,
  ClusterBrief,
  Lead,
  LeadUpdate,
  ObjectionPlaybookEntry,
  PriorityTier,
} from "@/lib/types";
import { ClusterSprintView } from "./ClusterSprintView";
import { FeatureSpotlight, type TourTab } from "./FeatureSpotlight";
import { LeadBrief } from "./LeadBrief";
import { LeadCopilot } from "./LeadCopilot";
import { LeadIntakeModal } from "./LeadIntakeModal";
import { McpSettingsModal } from "./McpSettingsModal";
import { OverviewDashboard } from "./OverviewDashboard";
import { PlaybookView } from "./PlaybookView";
import { PriorityBadge, ScoreMiniBar } from "./PriorityBadge";

type FilterTier = "All" | PriorityTier;
type WorkspaceTab = "overview" | "queue" | "sprint" | "playbook";

export function LeadDashboard() {
  const router = useRouter();
  const [leads, setLeads] = useState<Lead[]>([]);
  const [playbookEntries, setPlaybookEntries] = useState<
    ObjectionPlaybookEntry[]
  >([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loadingLeads, setLoadingLeads] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [globalError, setGlobalError] = useState<string | null>(null);

  const [workspaceTab, setWorkspaceTab] = useState<WorkspaceTab>("overview");
  const [filterTier, setFilterTier] = useState<FilterTier>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [focusedClusterKey, setFocusedClusterKey] = useState<string | null>(
    null
  );
  const [focusedTag, setFocusedTag] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isMcpOpen, setIsMcpOpen] = useState(false);
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isTourOpen, setIsTourOpen] = useState(false);
  const [tourStep, setTourStep] = useState(0);
  const [mobileShowBrief, setMobileShowBrief] = useState(false);
  const [urlHydrated, setUrlHydrated] = useState(false);

  // Auto-open the guided feature spotlight once for first-time visitors
  useEffect(() => {
    try {
      const seen = window.localStorage.getItem("leadbook_tour_seen");
      if (!seen) {
        const timer = window.setTimeout(() => setIsTourOpen(true), 450);
        return () => window.clearTimeout(timer);
      }
    } catch {
      // Ignore storage access errors
    }
  }, []);

  const handleCloseTour = useCallback(() => {
    setIsTourOpen(false);
    try {
      window.localStorage.setItem("leadbook_tour_seen", "1");
    } catch {
      // Ignore storage errors
    }
  }, []);

  const handleTourSwitchTab = useCallback((tab: TourTab) => {
    setWorkspaceTab(tab);
    if (tab === "queue") {
      setMobileShowBrief(false);
    }
  }, []);

  // Hydrate initial state from URL query params (refresh-safe & shareable)
  useEffect(() => {
    const applyParams = () => {
      const sp = new URLSearchParams(window.location.search);
      const tab = sp.get("tab");
      if (
        tab === "overview" ||
        tab === "queue" ||
        tab === "sprint" ||
        tab === "playbook"
      ) {
        setWorkspaceTab(tab);
      } else if (sp.get("lead") || sp.get("tier")) {
        setWorkspaceTab("queue");
      } else {
        setWorkspaceTab("overview");
      }

      const tier = sp.get("tier");
      if (tier === "All" || tier === "Hot" || tier === "Warm" || tier === "Cold") {
        setFilterTier(tier);
      }

      const leadParam = sp.get("lead");
      if (leadParam) {
        setSelectedId(leadParam);
        setMobileShowBrief(true);
      }

      setIsCopilotOpen(sp.get("assistant") === "1");
      setFocusedClusterKey(sp.get("cluster"));
      setFocusedTag(sp.get("tag"));
    };

    applyParams();
    setUrlHydrated(true);

    window.addEventListener("popstate", applyParams);
    return () => window.removeEventListener("popstate", applyParams);
  }, []);

  // Keep URL query params in sync without breaking static generation
  useEffect(() => {
    if (!urlHydrated) return;
    const sp = new URLSearchParams();
    if (workspaceTab !== "overview") sp.set("tab", workspaceTab);
    if (workspaceTab === "queue") {
      if (selectedId) sp.set("lead", selectedId);
      if (filterTier !== "All") sp.set("tier", filterTier);
      if (isCopilotOpen) sp.set("assistant", "1");
    } else if (workspaceTab === "sprint" && focusedClusterKey) {
      sp.set("cluster", focusedClusterKey);
    } else if (workspaceTab === "playbook" && focusedTag) {
      sp.set("tag", focusedTag);
    }

    const qs = sp.toString();
    const nextUrl = qs ? `${window.location.pathname}?${qs}` : window.location.pathname;
    if (window.location.pathname + window.location.search !== nextUrl) {
      window.history.replaceState(null, "", nextUrl);
    }
  }, [
    urlHydrated,
    workspaceTab,
    selectedId,
    filterTier,
    isCopilotOpen,
    focusedClusterKey,
    focusedTag,
  ]);

  const [messagesByLead, setMessagesByLead] = useState<
    Record<string, ChatMessage[]>
  >({});
  const [sourcesByMessageId, setSourcesByMessageId] = useState<
    Record<string, string[]>
  >({});
  const [updatesByLead, setUpdatesByLead] = useState<
    Record<string, LeadUpdate[]>
  >({});
  const [loadingDetails, setLoadingDetails] = useState(false);
  const [sendingChat, setSendingChat] = useState(false);
  const [chatError, setChatError] = useState<string | null>(null);

  const fetchInitialData = useCallback(async () => {
    setLoadingLeads(true);
    setGlobalError(null);
    try {
      const [leadsRes, playbookRes] = await Promise.all([
        fetch("/api/leads"),
        fetch("/api/playbook").catch(() => null),
      ]);
      const leadsData = await leadsRes.json();
      if (!leadsRes.ok) {
        setGlobalError(leadsData.error || "Failed to load leads.");
        return;
      }
      const list = (leadsData.leads || []) as Lead[];
      setLeads(list);
      setSelectedId((prev) =>
        prev && list.some((l) => l.id === prev) ? prev : list[0]?.id ?? null
      );

      if (playbookRes && playbookRes.ok) {
        const pbData = await playbookRes.json();
        setPlaybookEntries((pbData.entries || []) as ObjectionPlaybookEntry[]);
      }
    } catch {
      setGlobalError(
        "Unable to connect to the server. Verify Supabase variables in .env.local."
      );
    } finally {
      setLoadingLeads(false);
    }
  }, []);

  useEffect(() => {
    fetchInitialData();
  }, [fetchInitialData]);

  useEffect(() => {
    if (!selectedId) return;
    if (messagesByLead[selectedId] && updatesByLead[selectedId]) return;

    let cancelled = false;
    setLoadingDetails(true);
    setChatError(null);

    fetch(`/api/leads/${selectedId}`)
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load lead");
        if (!cancelled) {
          setMessagesByLead((prev) => ({
            ...prev,
            [selectedId]: (data.messages || []) as ChatMessage[],
          }));
          setUpdatesByLead((prev) => ({
            ...prev,
            [selectedId]: (data.updates || []) as LeadUpdate[],
          }));
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setChatError(
            err instanceof Error ? err.message : "Could not load lead details."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoadingDetails(false);
      });

    return () => {
      cancelled = true;
    };
  }, [selectedId, messagesByLead, updatesByLead]);

  const handleSeedDemo = async () => {
    setSeeding(true);
    setGlobalError(null);
    try {
      const res = await fetch("/api/leads/seed", { method: "POST" });
      const data = await res.json();
      if (!res.ok) {
        setGlobalError(data.error || "Could not load sample leads.");
        return;
      }
      const seededLeads = (data.leads || []) as Lead[];
      setLeads(seededLeads);
      setSelectedId(seededLeads[0]?.id ?? null);
      setMessagesByLead({});
      setUpdatesByLead({});

      const pbRes = await fetch("/api/playbook").catch(() => null);
      if (pbRes && pbRes.ok) {
        const pbData = await pbRes.json();
        setPlaybookEntries((pbData.entries || []) as ObjectionPlaybookEntry[]);
      }
    } catch {
      setGlobalError("Network error while loading sample leads.");
    } finally {
      setSeeding(false);
    }
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isCopilotOpen) {
        setIsCopilotOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [isCopilotOpen]);

  const handleLeadCreated = (
    lead: Lead,
    meta?: { deduplicated?: boolean; update?: LeadUpdate }
  ) => {
    setLeads((prev) => {
      const without = prev.filter((l) => l.id !== lead.id);
      return [lead, ...without].sort(
        (a, b) => b.priorityScore - a.priorityScore
      );
    });
    setSelectedId(lead.id);
    if (meta?.deduplicated && meta.update) {
      setUpdatesByLead((prev) => ({
        ...prev,
        [lead.id]: [meta.update!, ...(prev[lead.id] || [])],
      }));
    } else {
      setMessagesByLead((prev) => ({ ...prev, [lead.id]: [] }));
      setUpdatesByLead((prev) => ({ ...prev, [lead.id]: [] }));
    }
    setFilterTier("All");
    setWorkspaceTab("queue");
    setMobileShowBrief(true);
    setIsCopilotOpen(false);
  };

  const handleBatchImported = (importedLeads: Lead[]) => {
    setLeads((prev) => {
      const byId = new Map(prev.map((l) => [l.id, l]));
      for (const l of importedLeads) {
        byId.set(l.id, l);
      }
      return Array.from(byId.values()).sort(
        (a, b) => b.priorityScore - a.priorityScore
      );
    });
    if (importedLeads[0]) {
      setSelectedId(importedLeads[0].id);
      setFilterTier("All");
      setWorkspaceTab("queue");
    }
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
    setIsCopilotOpen(true);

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

      const assistantMsg = data.assistantMessage as ChatMessage;
      if (Array.isArray(data.sources) && data.sources.length > 0) {
        setSourcesByMessageId((prev) => ({
          ...prev,
          [assistantMsg.id]: data.sources as string[],
        }));
      }

      setMessagesByLead((prev) => ({
        ...prev,
        [selectedId]: [
          ...(prev[selectedId] || []),
          data.userMessage as ChatMessage,
          assistantMsg,
        ],
      }));
    } catch {
      setChatError("Network error while contacting Groq.");
    } finally {
      setSendingChat(false);
    }
  };

  const handleLogUpdate = async (note: string) => {
    if (!selectedId) return;
    const res = await fetch(`/api/leads/${selectedId}/updates`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ note }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to re-evaluate lead.");
    }

    const updatedLead = data.lead as Lead;
    const newUpdate = data.update as LeadUpdate;

    setLeads((prev) =>
      prev
        .map((l) => (l.id === updatedLead.id ? updatedLead : l))
        .sort((a, b) => b.priorityScore - a.priorityScore)
    );
    setUpdatesByLead((prev) => ({
      ...prev,
      [selectedId]: [newUpdate, ...(prev[selectedId] || [])],
    }));
  };

  const handleRewriteWithAngle = async (
    objectionTag: string,
    angle: string
  ) => {
    if (!selectedId) return;
    const res = await fetch(`/api/leads/${selectedId}/rewrite`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ objectionTag, angle }),
    });
    const data = await res.json();
    if (!res.ok) {
      setGlobalError(data.error || "Failed to rewrite reply.");
      return;
    }
    const updatedLead = data.lead as Lead;
    setLeads((prev) =>
      prev.map((l) => (l.id === updatedLead.id ? updatedLead : l))
    );
  };

  const handleSaveWinningAngle = async (tag: string, text: string) => {
    const res = await fetch("/api/playbook", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        tag,
        winningAngle: text,
        sourceLeadId: selectedId,
      }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to save winning angle.");
    }
    setPlaybookEntries((prev) => [
      data.entry as ObjectionPlaybookEntry,
      ...prev,
    ]);
  };

  const handleGenerateClusterBrief = async (
    clusterKey: string,
    leadIds: string[]
  ): Promise<ClusterBrief> => {
    const res = await fetch("/api/clusters/brief", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ clusterKey, leadIds }),
    });
    const data = await res.json();
    if (!res.ok) {
      throw new Error(data.error || "Failed to generate sprint brief.");
    }
    return data.brief as ClusterBrief;
  };

  const handleOpenLeadFromView = (leadId: string) => {
    setSelectedId(leadId);
    setWorkspaceTab("queue");
    setMobileShowBrief(true);
    setIsCopilotOpen(false);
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
        lead.budget.toLowerCase().includes(q) ||
        lead.clusterKey.toLowerCase().includes(q);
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

  const objectionStats = useMemo(
    () => computeObjectionStats(leads, playbookEntries),
    [leads, playbookEntries]
  );

  const clusters = useMemo(() => buildLeadClusters(leads), [leads]);
  const multiClusterCount = useMemo(
    () => clusters.filter((c) => c.leads.length >= 2).length,
    [clusters]
  );

  const activeLead = useMemo(
    () => leads.find((l) => l.id === selectedId) ?? null,
    [leads, selectedId]
  );

  const activeIndex = useMemo(
    () => filteredLeads.findIndex((l) => l.id === selectedId),
    [filteredLeads, selectedId]
  );

  const handlePrevLead =
    activeIndex > 0
      ? () => {
          setSelectedId(filteredLeads[activeIndex - 1].id);
          setChatError(null);
        }
      : undefined;

  const handleNextLead =
    activeIndex >= 0 && activeIndex < filteredLeads.length - 1
      ? () => {
          setSelectedId(filteredLeads[activeIndex + 1].id);
          setChatError(null);
        }
      : undefined;

  const leadPositionLabel =
    activeIndex >= 0 ? `${activeIndex + 1}/${filteredLeads.length}` : undefined;

  return (
    <div className="flex h-screen flex-col overflow-hidden bg-canvas">
      {/* Top bar */}
      <header className="flex shrink-0 flex-wrap items-center justify-between gap-2 border-b border-line bg-surface px-3 py-2 sm:h-12 sm:flex-nowrap sm:px-4 lg:px-5">
        <div className="flex items-center gap-3 sm:gap-5">
          <button
            type="button"
            onClick={() => setWorkspaceTab("overview")}
            className="text-sm font-semibold tracking-tight text-ink hover:text-accent transition"
          >
            Leadbook
          </button>

          <nav
            data-tour="nav-tabs"
            className="flex items-center gap-0.5 sm:gap-1"
            aria-label="Workspace views"
          >
            <button
              type="button"
              onClick={() => setWorkspaceTab("overview")}
              className={`rounded-md px-2 py-1 text-xs font-medium transition sm:px-2.5 ${
                workspaceTab === "overview"
                  ? "bg-subtle text-ink"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Overview
            </button>
            <button
              type="button"
              onClick={() => {
                setWorkspaceTab("queue");
                setMobileShowBrief(false);
              }}
              className={`rounded-md px-2 py-1 text-xs font-medium transition sm:px-2.5 ${
                workspaceTab === "queue"
                  ? "bg-subtle text-ink"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Queue
              {leads.length > 0 && (
                <span className="ml-1 font-mono text-[11px] text-ink-muted">
                  {counts.All}
                </span>
              )}
            </button>
            <button
              type="button"
              data-tour="tab-sprint"
              onClick={() => setWorkspaceTab("sprint")}
              className={`rounded-md px-2 py-1 text-xs font-medium transition sm:px-2.5 ${
                workspaceTab === "sprint"
                  ? "bg-subtle text-ink"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              <span className="sm:hidden">Sprint</span>
              <span className="hidden sm:inline">Call sprint</span>
              {multiClusterCount > 0 && (
                <span className="ml-1 font-mono text-[11px] text-ink-muted">
                  {multiClusterCount}
                </span>
              )}
            </button>
            <button
              type="button"
              data-tour="tab-playbook"
              onClick={() => setWorkspaceTab("playbook")}
              className={`rounded-md px-2 py-1 text-xs font-medium transition sm:px-2.5 ${
                workspaceTab === "playbook"
                  ? "bg-subtle text-ink"
                  : "text-ink-secondary hover:text-ink"
              }`}
            >
              Playbook
              {objectionStats.length > 0 && (
                <span className="ml-1 font-mono text-[11px] text-ink-muted">
                  {objectionStats.length}
                </span>
              )}
            </button>
          </nav>
        </div>

        <div className="flex items-center gap-2">
          {leads.length > 0 && (
            <span className="mr-1 hidden font-mono text-[11px] text-ink-muted md:inline">
              {counts.Hot} hot · {counts.Warm} warm · {counts.Cold} cold
            </span>
          )}
          <button
            type="button"
            onClick={() => {
              setTourStep(0);
              setIsTourOpen(true);
            }}
            className="inline-flex items-center gap-1 rounded-md border border-line px-2 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
            title="Replay feature spotlight tour"
          >
            <HelpCircle className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Tour</span>
          </button>
          <button
            type="button"
            data-tour="mcp-btn"
            onClick={() => setIsMcpOpen(true)}
            className="inline-flex items-center gap-1 rounded-md border border-line px-2.5 py-1.5 text-xs font-medium text-ink-secondary transition hover:border-line-strong hover:text-ink"
            title="Agent / MCP API tokens"
          >
            <KeyRound className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">MCP</span>
          </button>
          <button
            type="button"
            data-tour="new-lead-btn"
            onClick={() => setIsModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white transition hover:bg-accent-hover"
          >
            <Plus className="h-3.5 w-3.5" />
            New lead
          </button>
          <button
            type="button"
            onClick={async () => {
              await fetch("/api/auth/logout", { method: "POST" });
              router.push("/login");
              router.refresh();
            }}
            className="inline-flex items-center rounded-md border border-line p-1.5 text-ink-muted transition hover:border-line-strong hover:text-ink"
            title="Sign out"
            aria-label="Sign out"
          >
            <LogOut className="h-3.5 w-3.5" />
          </button>
        </div>
      </header>

      {globalError && (
        <div className="flex items-center justify-between border-b border-[#FECDCA] bg-[#FEF3F2] px-4 py-2 text-xs text-[#B42318]">
          <span>{globalError}</span>
          <button
            type="button"
            onClick={() => setGlobalError(null)}
            className="ml-4 font-medium underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Workspace Body */}
      {workspaceTab === "overview" ? (
        <div className="flex-1 overflow-hidden">
          <OverviewDashboard
            leads={leads}
            objectionStats={objectionStats}
            clusters={clusters}
            loading={loadingLeads}
            seeding={seeding}
            onSeedDemo={handleSeedDemo}
            onOpenNewLead={() => setIsModalOpen(true)}
            onOpenLead={handleOpenLeadFromView}
            onFilterQueue={(tier) => {
              setFilterTier(tier);
              setWorkspaceTab("queue");
              setMobileShowBrief(false);
            }}
            onOpenCluster={(clusterKey) => {
              setFocusedClusterKey(clusterKey);
              setWorkspaceTab("sprint");
            }}
            onOpenPlaybookTag={(tag) => {
              setFocusedTag(tag);
              setWorkspaceTab("playbook");
            }}
          />
        </div>
      ) : workspaceTab === "sprint" ? (
        <div className="flex-1 overflow-hidden">
          <ClusterSprintView
            clusters={clusters}
            focusedClusterKey={focusedClusterKey}
            onOpenLead={handleOpenLeadFromView}
            onGenerateBrief={handleGenerateClusterBrief}
          />
        </div>
      ) : workspaceTab === "playbook" ? (
        <div className="flex-1 overflow-hidden">
          <PlaybookView
            stats={objectionStats}
            focusedTag={focusedTag}
            onSaveWinningAngle={handleSaveWinningAngle}
            onOpenLead={handleOpenLeadFromView}
          />
        </div>
      ) : (
        <div className="relative flex flex-1 overflow-hidden">
          {/* Left pane: ranked lead queue (full-width on mobile when brief closed) */}
          <aside
            data-tour="queue-sidebar"
            className={`flex w-full shrink-0 flex-col border-r border-line bg-canvas md:w-72 lg:w-80 ${
              mobileShowBrief && activeLead ? "hidden md:flex" : "flex"
            }`}
          >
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
                {(["All", "Hot", "Warm", "Cold"] as FilterTier[]).map(
                  (tier) => (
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
                  )
                )}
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
                      Load 8 sample leads
                    </button>
                  )}
                </div>
              ) : (
                <ul className="divide-y divide-line">
                  {filteredLeads.map((lead) => {
                    const isActive = lead.id === selectedId;
                    const nonAligned = lead.subtextSignal.status !== "ALIGNED";
                    return (
                      <li key={lead.id}>
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedId(lead.id);
                            setChatError(null);
                            setMobileShowBrief(true);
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
                          <div className="mt-0.5 flex items-center justify-between gap-2">
                            <p className="truncate text-xs text-ink-secondary">
                              {lead.clusterKey}
                            </p>
                            {nonAligned && (
                              <span
                                className={`shrink-0 font-mono text-[9px] font-semibold ${
                                  lead.subtextSignal.status === "MISMATCH"
                                    ? "text-[#B42318]"
                                    : "text-[#9A3412]"
                                }`}
                              >
                                {lead.subtextSignal.status}
                              </span>
                            )}
                          </div>
                          <div className="mt-1 flex items-center justify-between text-[11px] text-ink-muted">
                            <span className="truncate font-mono text-ink">
                              {lead.budget}
                            </span>
                            <span className="ml-2 shrink-0">
                              {lead.buyingTimeline}
                            </span>
                          </div>
                          <div className="mt-2">
                            <ScoreMiniBar
                              score={lead.priorityScore}
                              tier={lead.priorityTier}
                            />
                          </div>
                        </button>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          </aside>

          {/* Center Brief + On-Demand Follow-up Assistant Drawer */}
          {activeLead ? (
            <main
              className={`relative flex flex-1 overflow-hidden ${
                mobileShowBrief ? "flex" : "hidden md:flex"
              }`}
            >
              <section
                data-tour="lead-brief"
                className="min-w-0 flex-1 overflow-hidden"
              >
                <LeadBrief
                  lead={activeLead}
                  updates={updatesByLead[activeLead.id] || []}
                  loadingUpdates={loadingDetails}
                  objectionStats={objectionStats}
                  onAskCopilot={handleSendChat}
                  onOpenCopilot={() => setIsCopilotOpen(true)}
                  onBackToQueue={() => {
                    setMobileShowBrief(false);
                    setIsCopilotOpen(false);
                  }}
                  onPrevLead={handlePrevLead}
                  onNextLead={handleNextLead}
                  leadPositionLabel={leadPositionLabel}
                  onDelete={handleDeleteLead}
                  onLogUpdate={handleLogUpdate}
                  onRewriteWithAngle={handleRewriteWithAngle}
                  onSaveWinningAngle={handleSaveWinningAngle}
                  deleting={deleting}
                />
              </section>

              {/* On-demand Follow-up Assistant Drawer */}
              {isCopilotOpen && (
                <>
                  {/* Subtle backdrop on mobile/tablet overlay */}
                  <div
                    className="fixed inset-0 z-30 bg-ink/30 xl:hidden"
                    onClick={() => setIsCopilotOpen(false)}
                    aria-hidden="true"
                  />
                  <section className="fixed inset-y-0 right-0 z-40 flex w-full max-w-sm flex-col border-l border-line bg-canvas shadow-lg xl:static xl:z-auto xl:w-[360px] xl:max-w-none xl:shrink-0 xl:shadow-none 2xl:w-[400px]">
                    <LeadCopilot
                      lead={activeLead}
                      messages={messagesByLead[activeLead.id] || []}
                      sourcesByMessageId={sourcesByMessageId}
                      loadingMessages={loadingDetails}
                      sending={sendingChat}
                      error={chatError}
                      onSend={handleSendChat}
                      onSaveWinningAngle={handleSaveWinningAngle}
                      onClose={() => setIsCopilotOpen(false)}
                    />
                  </section>
                </>
              )}
            </main>
          ) : (
            <main className="hidden flex-1 flex-col items-center justify-center bg-surface p-8 text-center md:flex">
              <h2 className="text-base font-semibold text-ink">
                No leads in queue
              </h2>
              <p className="mt-1 max-w-sm text-sm text-ink-secondary">
                Add an inquiry to analyze and prioritize it, or load 8 sample
                leads demonstrating scoring, audit trails, subtext radar,
                playbook patterns, and call sprint clusters.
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
                  Load 8 sample leads
                </button>
              </div>
            </main>
          )}
        </div>
      )}

      <LeadIntakeModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onCreated={handleLeadCreated}
        onBatchImported={handleBatchImported}
      />

      <McpSettingsModal
        isOpen={isMcpOpen}
        onClose={() => setIsMcpOpen(false)}
      />

      <FeatureSpotlight
        isOpen={isTourOpen}
        stepIndex={tourStep}
        onStepChange={setTourStep}
        onSwitchTab={handleTourSwitchTab}
        onClose={handleCloseTour}
      />
    </div>
  );
}
