import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { mapCsvToLeads } from "@/lib/csv";
import { ingestLeadForOwner } from "@/lib/ingest";
import type { Lead } from "@/lib/types";

export const dynamic = "force-dynamic";

const ImportCsvSchema = z.object({
  csvText: z.string().trim().min(10, "CSV content is empty.").max(200000),
});

const MAX_ROWS_PER_BATCH = 15;

export async function POST(req: NextRequest) {
  const { user, error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = ImportCsvSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid CSV payload" },
        { status: 400 }
      );
    }

    const mapped = mapCsvToLeads(parsed.data.csvText);
    if (mapped.length === 0) {
      return NextResponse.json(
        {
          error:
            "No valid lead rows found. Include a header row (e.g. name, phone, location, requirement, budget, timeline, message).",
        },
        { status: 400 }
      );
    }

    const batch = mapped.slice(0, MAX_ROWS_PER_BATCH);
    const truncated = mapped.length > MAX_ROWS_PER_BATCH;

    let created = 0;
    let deduplicated = 0;
    let failed = 0;
    const leads: Lead[] = [];
    const results: Array<{
      name: string;
      status: "created" | "deduplicated" | "failed";
      score?: number;
      tier?: string;
      error?: string;
    }> = [];

    for (const row of batch) {
      try {
        const res = await ingestLeadForOwner(user.id, row);
        leads.push(res.lead);
        if (res.deduplicated) {
          deduplicated += 1;
          results.push({
            name: res.lead.name,
            status: "deduplicated",
            score: res.lead.priorityScore,
            tier: res.lead.priorityTier,
          });
        } else {
          created += 1;
          results.push({
            name: res.lead.name,
            status: "created",
            score: res.lead.priorityScore,
            tier: res.lead.priorityTier,
          });
        }
      } catch (err) {
        failed += 1;
        results.push({
          name: row.name,
          status: "failed",
          error: err instanceof Error ? err.message : "Failed to import row",
        });
      }
    }

    return NextResponse.json({
      created,
      deduplicated,
      failed,
      truncated,
      totalInFile: mapped.length,
      leads,
      results,
    });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "CSV import failed";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
