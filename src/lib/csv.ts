/**
 * Zero-dependency RFC-4180-safe CSV parser + smart header mapping for real-estate portal exports.
 */

export function parseCsvRows(csvText: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;

  const text = csvText.replace(/^\uFEFF/, ""); // strip UTF-8 BOM

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        field += '"';
        i += 1;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field.trim());
      field = "";
    } else if (ch === "\n") {
      row.push(field.trim());
      if (row.some((c) => c.length > 0)) rows.push(row);
      row = [];
      field = "";
    } else if (ch === "\r") {
      // handle CRLF on next char
    } else {
      field += ch;
    }
  }

  row.push(field.trim());
  if (row.some((c) => c.length > 0)) rows.push(row);

  return rows;
}

export interface ParsedCsvLead {
  name: string;
  phone: string;
  email: string;
  location: string;
  propertyRequirement: string;
  budget: string;
  buyingTimeline: string;
  customerMessage: string;
  source: string;
}

function pickColumn(
  headers: string[],
  values: string[],
  aliases: string[]
): string {
  for (const alias of aliases) {
    const idx = headers.findIndex(
      (h) => h === alias || h.includes(alias)
    );
    if (idx !== -1 && values[idx]?.trim()) {
      return values[idx].trim();
    }
  }
  return "";
}

export function mapCsvToLeads(csvText: string): ParsedCsvLead[] {
  const rows = parseCsvRows(csvText);
  if (rows.length < 2) return [];

  const headers = rows[0].map((h) => h.toLowerCase().replace(/[_-]+/g, " ").trim());
  const results: ParsedCsvLead[] = [];

  for (let i = 1; i < rows.length; i++) {
    const values = rows[i];
    const name = pickColumn(headers, values, [
      "name",
      "full name",
      "buyer",
      "lead",
      "customer",
    ]);
    const customerMessage = pickColumn(headers, values, [
      "message",
      "inquiry",
      "enquiry",
      "transcript",
      "notes",
      "comments",
      "details",
    ]);

    if (!name && !customerMessage) continue;

    results.push({
      name: name || `Lead #${i}`,
      phone: pickColumn(headers, values, ["phone", "mobile", "whatsapp", "tel", "contact"]),
      email: pickColumn(headers, values, ["email", "mail"]),
      location:
        pickColumn(headers, values, ["location", "area", "locality", "city", "neighborhood"]) ||
        "Not specified",
      propertyRequirement:
        pickColumn(headers, values, ["property requirement", "requirement", "property", "type", "config", "bhk"]) ||
        "Not specified",
      budget:
        pickColumn(headers, values, ["budget", "price", "max price", "range"]) ||
        "Not specified",
      buyingTimeline:
        pickColumn(headers, values, ["buying timeline", "timeline", "possession", "move in", "urgency"]) ||
        "Not specified",
      customerMessage:
        customerMessage ||
        `Inbound inquiry for ${pickColumn(headers, values, ["property", "requirement"]) || "property"} (no message body provided).`,
      source:
        pickColumn(headers, values, ["source", "channel", "portal", "campaign"]) ||
        "CSV Import",
    });
  }

  return results;
}

export function normalizePhone(raw?: string | null): string {
  if (!raw) return "";
  const digits = raw.replace(/\D/g, "");
  return digits.length >= 7 ? digits.slice(-10) : "";
}

export function normalizeEmail(raw?: string | null): string {
  if (!raw) return "";
  const trimmed = raw.trim().toLowerCase();
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : "";
}
