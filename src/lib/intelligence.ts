import type {
  Lead,
  LeadCluster,
  ObjectionPlaybookEntry,
  ObjectionStat,
} from "./types";

const DEFAULT_COUNTER_FRAMES: Record<string, string> = {
  "high-maintenance-fees":
    "Share the exact monthly maintenance fee per sq ft up front and separate core upkeep from optional club amenities—contrast with older buildings' surprise repair bills.",
  "builder-delay-risk":
    "Anchor on RERA registration IDs and the builder's last two handover timelines, or pair a near-possession option with a ready resale unit for immediate yield.",
  "interest-rate-concern":
    "Frame the payment around a lender buydown or future refinance option versus 12 more months of unrecoverable rent—run side-by-side net monthly outlay.",
  "price-vs-resale":
    "Compare total cost of ownership (stamp duty, interiors, maintenance, rental readiness) rather than headline per-sq-ft price alone.",
  "budget-gap":
    "Be transparent on market floor pricing early and offer 1–2 realistic adjacent formats (garden apartment or resale row house) to test flexibility before touring.",
  "loan-pre-approval":
    "Introduce a fast-track mortgage desk contact to lock a conditional sanction within 48 hours so strong units aren't lost during processing.",
  "property-tax-concern":
    "Send a side-by-side annual tax estimate by county/zone using the buyer's exact price band so total monthly escrow feels concrete.",
  "bidding-war-risk":
    "Focus on listings with 20+ days on market or discreet pre-market options where clean financing beats escalation clauses.",
  "sunlight-layout":
    "Pre-filter strictly by compass orientation and floor level, and offer daytime viewing slots so light quality is proven on site.",
  "timeline-vague":
    "Move to a low-friction monthly market snapshot instead of calling weekly; ask one narrowing question (commute or school priority) to keep the door open.",
  "spouse-approval":
    "Send a compact 1-page visual shortlist designed to share in 2 minutes, and offer a brief joint weekend walkthrough.",
  "distance-to-it-corridor":
    "Highlight off-peak vs. peak commute times and upcoming metro/flyover links alongside closer compact alternatives.",
};

export function normalizeObjectionTag(raw: string): string {
  return raw
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .slice(0, 48);
}

export function formatObjectionTag(tag: string): string {
  return tag
    .split("-")
    .filter(Boolean)
    .map((part) => {
      if (part === "rera" || part === "it" || part === "hoa") {
        return part.toUpperCase();
      }
      return part.charAt(0).toUpperCase() + part.slice(1);
    })
    .join(" ");
}

export function getDefaultCounterFrame(tag: string): string {
  const normalized = normalizeObjectionTag(tag);
  return (
    DEFAULT_COUNTER_FRAMES[normalized] ||
    "Acknowledge the concern directly, back your reply with one concrete comparison or verifiable figure, and propose a low-friction next step."
  );
}

export function computeObjectionStats(
  leads: Lead[],
  playbookEntries: ObjectionPlaybookEntry[]
): ObjectionStat[] {
  const map = new Map<
    string,
    { leadIds: string[]; leadNames: string[] }
  >();

  for (const lead of leads) {
    const uniqueTags = Array.from(
      new Set(
        (lead.objectionTags || [])
          .map(normalizeObjectionTag)
          .filter(Boolean)
      )
    );
    for (const tag of uniqueTags) {
      const existing = map.get(tag) || { leadIds: [], leadNames: [] };
      existing.leadIds.push(lead.id);
      existing.leadNames.push(lead.name);
      map.set(tag, existing);
    }
  }

  // Ensure tags that have saved winning angles also appear even if no current lead has them
  for (const entry of playbookEntries) {
    const tag = normalizeObjectionTag(entry.tag);
    if (tag && !map.has(tag)) {
      map.set(tag, { leadIds: [], leadNames: [] });
    }
  }

  const anglesByTag = new Map<string, ObjectionPlaybookEntry[]>();
  for (const entry of playbookEntries) {
    const tag = normalizeObjectionTag(entry.tag);
    const list = anglesByTag.get(tag) || [];
    list.push({ ...entry, tag });
    anglesByTag.set(tag, list);
  }

  return Array.from(map.entries())
    .map(([tag, info]) => ({
      tag,
      label: formatObjectionTag(tag),
      count: info.leadIds.length,
      leadIds: info.leadIds,
      leadNames: info.leadNames,
      defaultCounterFrame: getDefaultCounterFrame(tag),
      winningAngles: anglesByTag.get(tag) || [],
    }))
    .sort((a, b) => {
      if (b.count !== a.count) return b.count - a.count;
      return b.winningAngles.length - a.winningAngles.length;
    });
}

export function buildLeadClusters(leads: Lead[]): LeadCluster[] {
  const activeLeads = leads.filter(
    (l) => l.priorityTier === "Hot" || l.priorityTier === "Warm"
  );

  const groups = new Map<string, Lead[]>();
  for (const lead of activeLeads) {
    const key = lead.clusterKey || "General • Property";
    const list = groups.get(key) || [];
    list.push(lead);
    groups.set(key, list);
  }

  return Array.from(groups.entries())
    .map(([clusterKey, clusterLeads]) => {
      const sortedLeads = [...clusterLeads].sort(
        (a, b) => b.priorityScore - a.priorityScore
      );

      const tagCounts = new Map<string, number>();
      for (const l of sortedLeads) {
        const unique = Array.from(
          new Set(l.objectionTags.map(normalizeObjectionTag))
        );
        for (const tag of unique) {
          tagCounts.set(tag, (tagCounts.get(tag) || 0) + 1);
        }
      }

      const commonObjectionTags = Array.from(tagCounts.entries())
        .sort((a, b) => b[1] - a[1])
        .slice(0, 4)
        .map(([tag]) => tag);

      return {
        clusterKey,
        leads: sortedLeads,
        commonObjectionTags,
        hotCount: sortedLeads.filter((l) => l.priorityTier === "Hot").length,
        warmCount: sortedLeads.filter((l) => l.priorityTier === "Warm").length,
      };
    })
    .sort((a, b) => {
      // Multi-lead Call Sprint clusters first, then by size, then by top score
      const aMulti = a.leads.length >= 2 ? 1 : 0;
      const bMulti = b.leads.length >= 2 ? 1 : 0;
      if (bMulti !== aMulti) return bMulti - aMulti;
      if (b.leads.length !== a.leads.length)
        return b.leads.length - a.leads.length;
      return (b.leads[0]?.priorityScore || 0) - (a.leads[0]?.priorityScore || 0);
    });
}
