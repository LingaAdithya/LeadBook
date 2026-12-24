"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { BookmarkPlus, Check, Copy, Loader2, Send, X } from "lucide-react";
import { formatObjectionTag } from "@/lib/intelligence";
import type { ChatMessage, Lead } from "@/lib/types";
import { SafeMarkdown } from "./SafeMarkdown";

const QUICK_PROMPTS = [
  "What should I emphasize on the call?",
  "Make my reply more assertive",
  "How should I handle their main objection?",
  "Draft a short WhatsApp follow-up",
];

interface LeadCopilotProps {
  lead: Lead;
  messages: ChatMessage[];
  sourcesByMessageId: Record<string, string[]>;
  loadingMessages: boolean;
  sending: boolean;
  error: string | null;
  onSend: (text: string) => void;
  onSaveWinningAngle: (tag: string, text: string) => Promise<void>;
  onClose?: () => void;
}

export function LeadCopilot({
  lead,
  messages,
  sourcesByMessageId,
  loadingMessages,
  sending,
  error,
  onSend,
  onSaveWinningAngle,
  onClose,
}: LeadCopilotProps) {
  const [input, setInput] = useState("");
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [savingMsgId, setSavingMsgId] = useState<string | null>(null);
  const [savedMsgId, setSavedMsgId] = useState<string | null>(null);
  const [selectedTag, setSelectedTag] = useState<string>("");
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    setInput("");
    onSend(trimmed);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      const cleaned = text.replace(/^>\s?/gm, "").trim();
      await navigator.clipboard.writeText(cleaned);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1600);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  const handleSaveAngle = async (msg: ChatMessage) => {
    const tag = selectedTag || lead.objectionTags[0] || "general-objection";
    const cleaned = msg.content.replace(/^>\s?/gm, "").trim();
    await onSaveWinningAngle(tag, cleaned);
    setSavingMsgId(null);
    setSavedMsgId(msg.id);
    setTimeout(() => setSavedMsgId(null), 2000);
  };

  return (
    <div className="flex h-full flex-col bg-canvas">
      {/* Header */}
      <div className="flex items-center justify-between gap-2 border-b border-line bg-surface px-4 py-3">
        <div className="min-w-0">
          <h2 className="text-xs font-semibold text-ink">
            Follow-up assistant
          </h2>
          <p className="truncate text-[11px] text-ink-muted">
            RAG context: {lead.name} · {lead.budget}
          </p>
        </div>
        {onClose && (
          <button
            type="button"
            onClick={onClose}
            className="rounded p-1 text-ink-muted transition hover:bg-subtle hover:text-ink"
            title="Close assistant (Esc)"
            aria-label="Close assistant"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      {/* Messages */}
      <div className="flex-1 overflow-y-auto px-4 py-4">
        {loadingMessages ? (
          <div className="flex h-full items-center justify-center gap-2 text-xs text-ink-muted">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            Loading thread...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex h-full flex-col justify-center">
            <p className="text-xs font-medium text-ink-secondary">
              Crisp call prep &amp; replies grounded in {lead.name}&apos;s data.
            </p>
            <div className="mt-3 space-y-1.5">
              {QUICK_PROMPTS.map((prompt) => (
                <button
                  key={prompt}
                  type="button"
                  onClick={() => onSend(prompt)}
                  disabled={sending}
                  className="block w-full rounded-md border border-line bg-surface px-3 py-2 text-left text-xs text-ink transition hover:border-line-strong hover:bg-subtle/60 disabled:opacity-50"
                >
                  {prompt}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="space-y-3.5">
            {messages.map((msg) => {
              const isUser = msg.role === "user";
              const sources = sourcesByMessageId[msg.id];

              return (
                <div
                  key={msg.id}
                  className={`flex flex-col ${isUser ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-[94%] rounded-md px-3 py-2 ${
                      isUser
                        ? "bg-ink text-xs leading-relaxed text-white"
                        : "border border-line bg-surface text-ink"
                    }`}
                  >
                    {isUser ? (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    ) : (
                      <SafeMarkdown content={msg.content} />
                    )}
                  </div>

                  {!isUser && (
                    <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.content)}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-muted transition hover:text-ink"
                      >
                        {copiedId === msg.id ? (
                          <>
                            <Check className="h-3 w-3 text-accent" />
                            Copied
                          </>
                        ) : (
                          <>
                            <Copy className="h-3 w-3" />
                            Copy
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          setSelectedTag(
                            lead.objectionTags[0] || "general-objection"
                          );
                          setSavingMsgId(
                            savingMsgId === msg.id ? null : msg.id
                          );
                        }}
                        className="inline-flex items-center gap-1 text-[10px] font-medium text-ink-muted transition hover:text-accent"
                      >
                        <BookmarkPlus className="h-3 w-3" />
                        {savedMsgId === msg.id ? "Saved" : "Save angle"}
                      </button>

                      {sources && sources.length > 0 && (
                        <span className="font-mono text-[9px] text-ink-muted">
                          via {sources.join(" · ")}
                        </span>
                      )}
                    </div>
                  )}

                  {!isUser && savingMsgId === msg.id && (
                    <div className="mt-1.5 flex flex-wrap items-center gap-1.5 rounded border border-line bg-surface p-2 text-[11px]">
                      <select
                        value={selectedTag}
                        onChange={(e) => setSelectedTag(e.target.value)}
                        className="rounded border border-line bg-canvas px-1.5 py-0.5 text-[11px] text-ink focus:border-accent focus:outline-none"
                      >
                        {(lead.objectionTags.length > 0
                          ? lead.objectionTags
                          : ["general-objection"]
                        ).map((tag) => (
                          <option key={tag} value={tag}>
                            {formatObjectionTag(tag)}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        onClick={() => handleSaveAngle(msg)}
                        className="rounded bg-accent px-2 py-0.5 text-[11px] font-medium text-white hover:bg-accent-hover"
                      >
                        Save
                      </button>
                    </div>
                  )}
                </div>
              );
            })}

            {sending && (
              <div className="flex items-center gap-2 text-xs text-ink-muted">
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
                Retrieving context &amp; drafting...
              </div>
            )}

            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Quick prompts row once conversation starts */}
      {messages.length > 0 && (
        <div className="flex gap-1.5 overflow-x-auto border-t border-line bg-surface px-3 py-2">
          {QUICK_PROMPTS.slice(0, 3).map((prompt) => (
            <button
              key={prompt}
              type="button"
              disabled={sending}
              onClick={() => onSend(prompt)}
              className="shrink-0 rounded border border-line bg-canvas px-2 py-1 text-[11px] text-ink-secondary transition hover:border-line-strong hover:text-ink disabled:opacity-50"
            >
              {prompt}
            </button>
          ))}
        </div>
      )}

      {error && (
        <div className="mx-3 mb-2 rounded border border-[#FECDCA] bg-[#FEF3F2] px-3 py-1.5 text-xs text-[#B42318]">
          {error}
        </div>
      )}

      {/* Composer */}
      <form
        onSubmit={handleSubmit}
        className="border-t border-line bg-surface p-3"
      >
        <div className="flex items-end gap-2 rounded-md border border-line bg-surface p-1 focus-within:border-accent">
          <textarea
            rows={1}
            placeholder="Ask a follow-up question..."
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                handleSubmit(e);
              }
            }}
            className="max-h-24 flex-1 resize-none bg-transparent px-2 py-1.5 text-xs text-ink placeholder:text-ink-muted/70 focus:outline-none"
          />
          <button
            type="submit"
            disabled={!input.trim() || sending}
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded bg-accent text-white transition hover:bg-accent-hover disabled:cursor-not-allowed disabled:opacity-40"
            aria-label="Send message"
          >
            <Send className="h-3.5 w-3.5" />
          </button>
        </div>
      </form>
    </div>
  );
}
