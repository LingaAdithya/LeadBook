export type LogLevel = "debug" | "info" | "warn" | "error";

const LEVEL_WEIGHT: Record<LogLevel, number> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};

function getMinLevel(): LogLevel {
  const raw = (process.env.LOG_LEVEL || "info").toLowerCase();
  if (raw === "debug" || raw === "info" || raw === "warn" || raw === "error") {
    return raw;
  }
  return "info";
}

function shouldLog(level: LogLevel): boolean {
  return LEVEL_WEIGHT[level] >= LEVEL_WEIGHT[getMinLevel()];
}

const REDACT_KEYS = new Set([
  "apikey",
  "api_key",
  "authorization",
  "token",
  "password",
  "secret",
  "customermessage",
  "customer_message",
  "email",
  "phone",
]);

function sanitizeMeta(meta?: Record<string, unknown>): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(meta)) {
    if (REDACT_KEYS.has(k.toLowerCase())) {
      out[k] = "[REDACTED]";
    } else if (v instanceof Error) {
      out[k] = v.message;
    } else {
      out[k] = v;
    }
  }
  return out;
}

function emit(
  level: LogLevel,
  scope: string,
  event: string,
  meta?: Record<string, unknown>
) {
  if (!shouldLog(level)) return;

  const entry = {
    ts: new Date().toISOString(),
    level,
    scope,
    event,
    ...(meta ? sanitizeMeta(meta) : {}),
  };

  const line = JSON.stringify(entry);
  if (level === "error") {
    console.error(line);
  } else if (level === "warn") {
    console.warn(line);
  } else {
    console.log(line);
  }
}

export const logger = {
  debug: (scope: string, event: string, meta?: Record<string, unknown>) =>
    emit("debug", scope, event, meta),
  info: (scope: string, event: string, meta?: Record<string, unknown>) =>
    emit("info", scope, event, meta),
  warn: (scope: string, event: string, meta?: Record<string, unknown>) =>
    emit("warn", scope, event, meta),
  error: (scope: string, event: string, meta?: Record<string, unknown>) =>
    emit("error", scope, event, meta),
};
