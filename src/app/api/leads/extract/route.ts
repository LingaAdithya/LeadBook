import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { requireApiUser } from "@/lib/auth";
import { extractLeadFromRawText } from "@/lib/groq";

export const dynamic = "force-dynamic";

const ExtractRequestSchema = z.object({
  rawText: z
    .string()
    .trim()
    .min(10, "Paste at least a short inquiry, email, or WhatsApp message.")
    .max(5000),
});

export async function POST(req: NextRequest) {
  const { error: authError } = await requireApiUser();
  if (authError) return authError;

  try {
    const body = await req.json();
    const parsed = ExtractRequestSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid input" },
        { status: 400 }
      );
    }

    const extracted = await extractLeadFromRawText(parsed.data.rawText);
    return NextResponse.json({ extracted });
  } catch (err) {
    const message =
      err instanceof Error ? err.message : "Failed to extract lead fields";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
