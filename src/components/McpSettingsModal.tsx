"use client";

import { useEffect, useState, type FormEvent } from "react";
import { Check, Copy, Loader2, X } from "lucide-react";

interface McpTokenRecord {
  id: string;
  name: string;
  token_prefix: string;
  scope: "read" | "read_write";
  last_used_at: string | null;
  revoked_at: string | null;
  created_at: string;
}

interface McpSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export function McpSettingsModal({ isOpen, onClose }: McpSettingsModalProps) {
  const [tokens, setTokens] = useState<McpTokenRecord[]>([]);
  const [loading, setLoading] = useState(false);
  const [name, setName] = useState("");
  const [scope, setScope] = useState<"read" | "read_write">("read");
  const [creating, setCreating] = useState(false);
  const [newRawToken, setNewRawToken] = useState<string | null>(null);
  const [copied, setCopied] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setLoading(true);
    setError(null);
    fetch("/api/mcp/tokens")
      .then(async (res) => {
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || "Failed to load tokens");
        setTokens((data.tokens || []) as McpTokenRecord[]);
      })
      .catch((err) => {
        setError(err instanceof Error ? err.message : "Failed to load tokens.");
      })
      .finally(() => setLoading(false));
  }, [isOpen]);

  if (!isOpen) return null;

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || creating) return;
    setCreating(true);
    setError(null);
    try {
      const res = await fetch("/api/mcp/tokens", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: name.trim(), scope }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to create token");
      setNewRawToken(data.rawToken as string);
      setTokens((prev) => [data.token as McpTokenRecord, ...prev]);
      setName("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create token.");
    } finally {
      setCreating(false);
    }
  };

  const handleRevoke = async (id: string) => {
    const res = await fetch(`/api/mcp/tokens/${id}`, { method: "DELETE" });
    if (res.ok) {
      setTokens((prev) =>
        prev.map((t) =>
          t.id === id ? { ...t, revoked_at: new Date().toISOString() } : t
        )
      );
    }
  };

  const copyText = async (key: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(key);
      setTimeout(() => setCopied(null), 1600);
    } catch {
      // ignore
    }
  };

  const origin =
    typeof window !== "undefined" ? window.location.origin : "http://localhost:3000";

  const snippet = JSON.stringify(
    {
      mcpServers: {
        leadbook: {
          url: `${origin}/api/mcp`,
          headers: {
            Authorization: `Bearer ${newRawToken || "lb_mcp_YOUR_TOKEN"}`,
          },
        },
      },
    },
    null,
    2
  );

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/40 p-4">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-5 py-3.5">
          <div>
            <h2 className="text-sm font-semibold text-ink">
              Agent &amp; MCP access
            </h2>
            <p className="text-[11px] text-ink-muted">
              Scoped, revocable Bearer tokens for connecting external agents to
              your leads.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              setNewRawToken(null);
              onClose();
            }}
            className="rounded p-1 text-ink-muted hover:bg-subtle hover:text-ink"
            aria-label="Close"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto px-5 py-4 space-y-4">
          {error && (
            <div className="rounded border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-xs text-[#B42318]">
              {error}
            </div>
          )}

          {newRawToken && (
            <div className="rounded-md border border-[#C6DFD3] bg-[#EAF2EE] p-3 text-xs">
              <p className="font-semibold text-accent">
                Copy this token now — it won&apos;t be shown again.
              </p>
              <div className="mt-2 flex items-center gap-2">
                <code className="flex-1 overflow-x-auto rounded border border-line bg-surface px-2.5 py-1.5 font-mono text-[11px] text-ink">
                  {newRawToken}
                </code>
                <button
                  type="button"
                  onClick={() => copyText("token", newRawToken)}
                  className="inline-flex items-center gap-1 rounded bg-accent px-2.5 py-1.5 text-[11px] font-medium text-white hover:bg-accent-hover"
                >
                  {copied === "token" ? (
                    <Check className="h-3.5 w-3.5" />
                  ) : (
                    <Copy className="h-3.5 w-3.5" />
                  )}
                  {copied === "token" ? "Copied" : "Copy"}
                </button>
              </div>
            </div>
          )}

          {/* Create new token */}
          <form
            onSubmit={handleCreate}
            className="rounded-md border border-line bg-canvas p-3"
          >
            <p className="text-xs font-semibold text-ink-secondary">
              Create token
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              <input
                type="text"
                required
                placeholder="e.g. Claude Desktop (read-only)"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="min-w-[180px] flex-1 rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              />
              <select
                value={scope}
                onChange={(e) =>
                  setScope(e.target.value as "read" | "read_write")
                }
                className="rounded-md border border-line bg-surface px-2.5 py-1.5 text-xs text-ink focus:border-accent focus:outline-none"
              >
                <option value="read">read-only</option>
                <option value="read_write">read + write</option>
              </select>
              <button
                type="submit"
                disabled={creating || !name.trim()}
                className="inline-flex items-center gap-1 rounded-md bg-accent px-3 py-1.5 text-xs font-medium text-white hover:bg-accent-hover disabled:opacity-50"
              >
                {creating && <Loader2 className="h-3 w-3 animate-spin" />}
                Generate
              </button>
            </div>
          </form>

          {/* Config snippet */}
          <div>
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-ink-secondary">
                MCP client configuration
              </p>
              <button
                type="button"
                onClick={() => copyText("config", snippet)}
                className="inline-flex items-center gap-1 text-[11px] font-medium text-ink-muted hover:text-ink"
              >
                {copied === "config" ? (
                  <Check className="h-3 w-3 text-accent" />
                ) : (
                  <Copy className="h-3 w-3" />
                )}
                {copied === "config" ? "Copied" : "Copy JSON"}
              </button>
            </div>
            <pre className="mt-1.5 overflow-x-auto rounded-md border border-line bg-canvas p-3 font-mono text-[11px] leading-relaxed text-ink">
              {snippet}
            </pre>
          </div>

          {/* Existing tokens */}
          <div>
            <p className="text-xs font-semibold text-ink-secondary">
              Your tokens
            </p>
            {loading ? (
              <p className="mt-2 text-xs text-ink-muted">Loading...</p>
            ) : tokens.length === 0 ? (
              <p className="mt-2 text-xs text-ink-muted">
                No tokens created yet.
              </p>
            ) : (
              <ul className="mt-2 divide-y divide-line rounded-md border border-line">
                {tokens.map((t) => (
                  <li
                    key={t.id}
                    className="flex items-center justify-between gap-3 px-3 py-2 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-medium text-ink">
                        {t.name}{" "}
                        <span className="ml-1 rounded border border-line bg-canvas px-1.5 py-0.5 font-mono text-[10px] text-ink-secondary">
                          {t.scope}
                        </span>
                      </p>
                      <p className="font-mono text-[10px] text-ink-muted">
                        {t.token_prefix}
                        {t.revoked_at ? " · revoked" : ""}
                      </p>
                    </div>
                    {!t.revoked_at && (
                      <button
                        type="button"
                        onClick={() => handleRevoke(t.id)}
                        className="rounded border border-line px-2 py-1 text-[11px] text-ink-secondary hover:border-[#FECDCA] hover:bg-[#FEF3F2] hover:text-[#B42318]"
                      >
                        Revoke
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
