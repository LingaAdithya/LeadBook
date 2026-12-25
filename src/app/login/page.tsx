"use client";

import { useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Layers, Loader2, ShieldAlert } from "lucide-react";

type Mode = "login" | "signup";

export default function LoginPage() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>("login");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setLoading(true);

    try {
      const endpoint =
        mode === "login" ? "/api/auth/login" : "/api/auth/signup";
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }

      if (data.needsConfirmation) {
        setInfo(data.message);
        setMode("login");
        return;
      }

      router.push("/");
      router.refresh();
    } catch {
      setError("Network error. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-canvas lg:grid-cols-12">
      {/* Left editorial showcase / landing panel */}
      <div className="relative hidden flex-col justify-between overflow-hidden bg-[#143A2F] p-10 text-[#F6F5F1] lg:col-span-7 lg:flex xl:p-14">
        <div
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "linear-gradient(to right, #ffffff 1px, transparent 1px), linear-gradient(to bottom, #ffffff 1px, transparent 1px)",
            backgroundSize: "40px 40px",
          }}
        />

        <div className="relative z-10 flex items-center justify-between">
          <span className="text-base font-semibold tracking-tight">
            Leadbook
          </span>
          <span className="rounded border border-white/20 px-2.5 py-0.5 font-mono text-[11px] text-white/80">
            Real-Estate Lead Desk
          </span>
        </div>

        <div className="relative z-10 my-10 max-w-xl">
          <h1 className="text-3xl font-semibold leading-tight tracking-tight text-white xl:text-4xl">
            Know which buyers matter before you dial.
          </h1>
          <p className="mt-4 text-sm leading-relaxed text-white/75">
            Turn messy WhatsApp threads, portal exports, and web inquiries into
            ranked priority briefs, objection battlecards, and back-to-back call
            sprints in seconds.
          </p>

          {/* Compact live product preview card */}
          <div className="mt-8 rounded-lg border border-white/15 bg-white/[0.06] p-4 backdrop-blur-sm">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="text-sm font-semibold text-white">
                    Priya Menon
                  </span>
                  <span className="rounded border border-rose-300/40 bg-rose-500/20 px-1.5 py-0.5 font-mono text-[10px] font-medium text-rose-100">
                    Hot 94
                  </span>
                  <span className="rounded border border-emerald-300/40 bg-emerald-500/20 px-1.5 py-0.5 font-mono text-[10px] font-medium text-emerald-100">
                    ALIGNED
                  </span>
                </div>
                <p className="mt-1 font-mono text-[11px] text-white/70">
                  Indiranagar • 3BHK · ₹2.2–2.5 Cr · Immediate
                </p>
              </div>
              <span className="font-mono text-[10px] text-white/60">
                +8 audit delta
              </span>
            </div>
            <div className="mt-3 grid grid-cols-4 gap-2 border-t border-white/10 pt-3 font-mono text-[10px] text-white/75">
              <div>
                <span className="block text-white/50">Timeline</span>
                34 / 35
              </div>
              <div>
                <span className="block text-white/50">Intent</span>
                29 / 30
              </div>
              <div>
                <span className="block text-white/50">Budget</span>
                19 / 20
              </div>
              <div>
                <span className="block text-white/50">Objection</span>
                12 / 15
              </div>
            </div>
          </div>

          <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="space-y-1">
              <CheckCircle2 className="h-4 w-4 text-emerald-300" />
              <p className="text-xs font-semibold text-white">
                Explainable scores
              </p>
              <p className="text-[11px] leading-snug text-white/65">
                Hybrid deterministic + AI scoring with timestamped audit trails.
              </p>
            </div>
            <div className="space-y-1">
              <ShieldAlert className="h-4 w-4 text-amber-300" />
              <p className="text-xs font-semibold text-white">Subtext radar</p>
              <p className="text-[11px] leading-snug text-white/65">
                Spots polite stalls and brochure-only mismatches instantly.
              </p>
            </div>
            <div className="space-y-1">
              <Layers className="h-4 w-4 text-emerald-200" />
              <p className="text-xs font-semibold text-white">Call sprints</p>
              <p className="text-[11px] leading-snug text-white/65">
                Groups active Hot/Warm buyers by area and property type.
              </p>
            </div>
          </div>
        </div>

        <p className="relative z-10 font-mono text-[11px] text-white/50">
          Quick Paste · CSV Import · Inbound Webhook · Grounded RAG · MCP
        </p>
      </div>

      {/* Right panel: Sign in / Create account */}
      <div className="flex flex-col items-center justify-center px-5 py-12 lg:col-span-5">
        <div className="w-full max-w-sm">
          <div className="mb-6 lg:hidden">
            <h1 className="text-lg font-semibold tracking-tight text-ink">
              Leadbook
            </h1>
            <p className="mt-1 text-xs text-ink-secondary">
              Prioritize inbound real-estate leads before you dial.
            </p>
          </div>

          <div className="rounded-lg border border-line bg-surface p-6">
            <div className="mb-5 border-b border-line pb-4">
              <h2 className="text-base font-semibold tracking-tight text-ink">
                {mode === "login" ? "Welcome back" : "Create workspace"}
              </h2>
              <p className="mt-1 text-xs text-ink-secondary">
                {mode === "login"
                  ? "Sign in to access your prioritized lead pipeline."
                  : "Set up a private workspace for your inbound leads."}
              </p>
            </div>

            <div className="mb-4 flex gap-1 rounded-md border border-line bg-canvas p-0.5">
              <button
                type="button"
                onClick={() => {
                  setMode("login");
                  setError(null);
                }}
                className={`flex-1 rounded py-1.5 text-xs font-medium transition ${
                  mode === "login"
                    ? "bg-surface text-ink"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Sign in
              </button>
              <button
                type="button"
                onClick={() => {
                  setMode("signup");
                  setError(null);
                }}
                className={`flex-1 rounded py-1.5 text-xs font-medium transition ${
                  mode === "signup"
                    ? "bg-surface text-ink"
                    : "text-ink-secondary hover:text-ink"
                }`}
              >
                Create account
              </button>
            </div>

            {error && (
              <div className="mb-3 rounded-md border border-[#FECDCA] bg-[#FEF3F2] px-3 py-2 text-xs text-[#B42318]">
                {error}
              </div>
            )}
            {info && (
              <div className="mb-3 rounded-md border border-[#C6DFD3] bg-[#EAF2EE] px-3 py-2 text-xs text-accent">
                {info}
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-3.5">
              <div>
                <label className="mb-1 block text-xs font-medium text-ink-secondary">
                  Email
                </label>
                <input
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@brokerage.com"
                  className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-ink-secondary">
                  Password
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  autoComplete={
                    mode === "login" ? "current-password" : "new-password"
                  }
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimum 6 characters"
                  className="w-full rounded-md border border-line bg-surface px-3 py-2 text-sm text-ink placeholder:text-ink-muted/70 focus:border-accent focus:outline-none"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="flex w-full items-center justify-center gap-2 rounded-md bg-accent px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-accent-hover disabled:opacity-60"
              >
                {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {mode === "login" ? "Sign in" : "Create account"}
                {!loading && <ArrowRight className="h-3.5 w-3.5" />}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
