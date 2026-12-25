import { NextRequest, NextResponse } from "next/server";
import { ingestLeadForOwner } from "@/lib/ingest";
import { logMcpAudit, verifyMcpBearerToken } from "@/lib/mcp-auth";
import { CreateLeadInputSchema } from "@/lib/types";

export const dynamic = "force-dynamic";

function pickString(
  obj: Record<string, unknown>,
  keys: string[],
  fallback = ""
): string {
  for (const k of keys) {
    const val = obj[k];
    if (typeof val === "string" && val.trim().length > 0) {
      return val.trim();
    }
  }
  return fallback;
}

/**
 * Real-world inbound webhook for Zapier, Meta Lead Ads, 99acres/MagicBricks,
 * WhatsApp Business API, or CRM pushes.
 * Authenticate with a `read_write` Bearer token (`lb_mcp_...`).
 */
export async function POST(req: NextRequest) {
  const verified = await verifyMcpBearerToken(req.headers.get("authorization"));
  if (!verified) {
    return NextResponse.json(
      { error: "Invalid or revoked Bearer token." },
      { status: 401 }
    );
  }

  if (verified.scope !== "read_write") {
    await logMcpAudit({
      ownerId: verified.ownerId,
      tokenId: verified.tokenId,
      toolName: "webhook.lead_ingest",
      status: "denied",
      detail: "Token lacks read_write scope.",
    });
    return NextResponse.json(
      { error: "Token requires read_write scope for webhook ingestion." },
      { status: 403 }
    );
  }

  try {
    const rawBody = (await req.json()) as Record<string, unknown>;

    const normalized = {
      name: pickString(rawBody, ["name", "full_name", "buyer", "customer"], "Inbound Lead"),
      phone: pickString(rawBody, ["phone", "mobile", "whatsapp", "contact"]),
      email: pickString(rawBody, ["email", "mail"]),
      location: pickString(
        rawBody,
        ["location", "area", "locality", "city"],
        "Not specified"
      ),
      propertyRequirement: pickString(
        rawBody,
        ["propertyRequirement", "property_requirement", "requirement", "property", "config"],
        "Not specified"
      ),
      budget: pickString(rawBody, ["budget", "price", "max_price"], "Not specified"),
      buyingTimeline: pickString(
        rawBody,
        ["buyingTimeline", "buying_timeline", "timeline", "possession"],
        "Not specified"
      ),
      customerMessage: pickString(
        rawBody,
        ["customerMessage", "customer_message", "message", "inquiry", "enquiry", "notes", "transcript"]
      ),
      source: pickString(rawBody, ["source", "channel", "portal", "campaign"], "Webhook"),
    };

    const parsed = CreateLeadInputSchema.safeParse(normalized);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error:
            parsed.error.issues[0]?.message ||
            "Provide at least a name and customer message.",
        },
        { status: 400 }
      );
    }

    const result = await ingestLeadForOwner(verified.ownerId, parsed.data);

    await logMcpAudit({
      ownerId: verified.ownerId,
      tokenId: verified.tokenId,
      toolName: "webhook.lead_ingest",
      status: "ok",
      detail: `${result.deduplicated ? "deduplicated" : "created"}: ${result.lead.name} (${result.lead.priorityScore})`,
    });

    return NextResponse.json(
      {
        status: result.deduplicated ? "deduplicated_and_updated" : "created",
        leadId: result.lead.id,
        priorityScore: result.lead.priorityScore,
        priorityTier: result.lead.priorityTier,
        subtextStatus: result.lead.subtextSignal.status,
      },
      { status: result.deduplicated ? 200 : 201 }
    );
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Webhook ingestion failed.";
    await logMcpAudit({
      ownerId: verified.ownerId,
      tokenId: verified.tokenId,
      toolName: "webhook.lead_ingest",
      status: "error",
      detail: message,
    });
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
