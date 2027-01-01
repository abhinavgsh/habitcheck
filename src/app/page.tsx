/* eslint-disable @next/next/no-img-element */
"use client";

import { useEffect, useState } from "react";
import {
  Search,
  ArrowUpRight,
  AlertTriangle,
  CheckCircle2,
  Flame,
  Loader2,
  Sparkles,
  Copy,
  Check,
  Printer,
  Layers,
  Terminal,
  ShieldAlert,
  BookOpen,
  X,
  Zap,
  Brain,
  Activity,
} from "lucide-react";

type Quote = { stars: number; date: string; text: string };
type ChurnDriver = { driver: string; explanation: string; verbatim_quotes: Quote[] };
type JourneyStage = {
  stage: string;
  status: "Healthy" | "Strained" | "Broken";
  is_primary_fracture: boolean;
  diagnosis: string;
};

type TearSheetResponse = {
  meta: {
    appId: string;
    title: string;
    developer: string;
    icon: string;
    score: string;
    installs: string;
    genre: string;
    url: string;
    reviewsAnalyzed: number;
    generatedAt: string;
  };
  analysis: {
    verdict_tag: "Organic Habit" | "Utility Wedge" | "Subsidy-Dependent" | "Leaky Bucket";
    one_line_verdict: string;
    scores: {
      habit_strength: number;
      willingness_to_pay: number;
      churn_risk: number;
    };
    behavioral_lens?: {
      system1_pull: string;
      system2_jolt: string;
      trust_tax_verdict: string;
    };
    journey_fracture_map?: JourneyStage[];
    habit_vs_retention: string[];
    monetization_friction: string[];
    silent_churn_drivers: ChurnDriver[];
    founder_questions: string[];
  };
};

const QUICK_APPS = [
  { label: "Arivihan", tag: "AI Edtech", query: "Arivihan" },
  { label: "Snabbit", tag: "Quick Services", query: "Snabbit" },
  { label: "Seekho", tag: "Edutainment", query: "Seekho" },
  { label: "Zepto", tag: "Quick Commerce", query: "Zepto" },
];

const AGENT_STEPS = [
  "Resolving Android package & Play Store metadata (India)...",
  "Pulling stratified sample: 45 three-star, 30 one-star, 25 five-star reviews...",
  "Diagnosing System 1 habit pull vs. System 2 trust jolts...",
  "Mapping consumer journey fractures & verbatim churn proof...",
];

export default function Home() {
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(false);
  const [stepIdx, setStepIdx] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [data, setData] = useState<TearSheetResponse | null>(null);
  const [copied, setCopied] = useState(false);
  const [showMethod, setShowMethod] = useState(false);

  useEffect(() => {
    if (!loading) {
      setStepIdx(0);
      return;
    }
    const timer = setInterval(() => {
      setStepIdx((prev) => (prev < AGENT_STEPS.length - 1 ? prev + 1 : prev));
    }, 2200);
    return () => clearInterval(timer);
  }, [loading]);

  async function runDiligence(targetQuery: string) {
    if (!targetQuery.trim()) return;
    setQuery(targetQuery);
    setLoading(true);
    setError(null);
    setCopied(false);

    try {
      const res = await fetch("/api/analyze", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ query: targetQuery }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || "Something went wrong");
      setData(json);
    } catch (e: unknown) {
      setError(e instanceof Error ? e.message : "Something went wrong");
    } finally {
      setLoading(false);
    }
  }

  function copyMarkdown() {
    if (!data) return;
    const lines = [
      "# " + data.meta.title + " — Consumer Diligence Tear-Sheet",
      "**Verdict:** " + data.analysis.verdict_tag + " | " + data.analysis.one_line_verdict,
      "**Stats:** " +
        data.meta.installs +
        " installs | " +
        data.meta.score +
        "★ | Habit: " +
        data.analysis.scores.habit_strength +
        "/10 | WTP: " +
        data.analysis.scores.willingness_to_pay +
        "/10 | Churn Risk: " +
        data.analysis.scores.churn_risk +
        "/10",
      "",
    ];

    if (data.analysis.behavioral_lens) {
      lines.push(
        "## Behavioral Lens (System 1 vs. System 2)",
        "- **System 1 Pull (Automaticity):** " + data.analysis.behavioral_lens.system1_pull,
        "- **System 2 Jolt (Trust Tax):** " + data.analysis.behavioral_lens.system2_jolt,
        "- **Verdict:** " + data.analysis.behavioral_lens.trust_tax_verdict,
        ""
      );
    }

    if (data.analysis.journey_fracture_map) {
      lines.push(
        "## Consumer Journey Fracture Map",
        ...data.analysis.journey_fracture_map.map(
          (j, idx) =>
            "0" +
            (idx + 1) +
            ". **" +
            j.stage +
            "** [" +
            j.status +
            (j.is_primary_fracture ? " · PRIMARY FRACTURE" : "") +
            "]: " +
            j.diagnosis
        ),
        ""
      );
    }

    lines.push(
      "## Real Habit vs. Fake Retention",
      ...data.analysis.habit_vs_retention.map((b) => "- " + b),
      "",
      "## Paywall & Monetization Friction",
      ...data.analysis.monetization_friction.map((b) => "- " + b),
      "",
      "## Top Silent Churn Drivers",
      ...data.analysis.silent_churn_drivers.flatMap((d) => [
        "### " + d.driver,
        d.explanation,
        ...(d.verbatim_quotes || []).map(
          (q) => '> "' + q.text + '" (' + q.stars + "★, " + q.date + ")"
        ),
        "",
      ]),
      "## 3 Questions I'd Ask the Founder",
      ...data.analysis.founder_questions.map((q, i) => i + 1 + ". " + q)
    );

    navigator.clipboard.writeText(lines.join("\n"));
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }

  const badgeStyle = (tag: string) => {
    switch (tag) {
      case "Organic Habit":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "Utility Wedge":
        return "bg-sky-50 text-sky-800 border-sky-200";
      case "Subsidy-Dependent":
        return "bg-amber-50 text-amber-800 border-amber-200";
      default:
        return "bg-red-50 text-red-800 border-red-200";
    }
  };

  const stageStatusStyle = (status: string) => {
    switch (status) {
      case "Healthy":
        return "bg-emerald-50 text-emerald-800 border-emerald-200";
      case "Strained":
        return "bg-amber-50 text-amber-800 border-amber-200";
      default:
        return "bg-red-50 text-red-800 border-red-200";
    }
  };

  const scoreBarColor = (val: number, invert = false) => {
    if (invert) {
      if (val >= 7) return "bg-[#E84C1E]";
      if (val >= 4) return "bg-amber-500";
      return "bg-emerald-600";
    }
    if (val >= 7) return "bg-emerald-600";
    if (val >= 4) return "bg-amber-500";
    return "bg-[#E84C1E]";
  };

  return (
    <main className="min-h-screen bg-[#F6F5F1] text-neutral-900 font-sans selection:bg-orange-200/60 print:bg-white">
      {/* Top Navigation */}
      <header className="sticky top-0 z-20 border-b border-neutral-200/80 bg-[#F6F5F1]/90 backdrop-blur-md print:hidden">
        <div className="max-w-4xl mx-auto px-5 sm:px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <span className="h-2.5 w-2.5 rounded-full bg-[#E84C1E] ring-4 ring-orange-500/15" />
            <span className="font-semibold tracking-tight text-sm uppercase">HabitCheck</span>
            <span className="text-xs text-neutral-400 font-mono hidden sm:inline">
              v1.1 / BEHAVIORAL CONSUMER DILIGENCE
            </span>
          </div>
          <div className="flex items-center gap-2.5 text-xs font-mono">
            <span className="hidden md:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white border border-neutral-200/80 text-neutral-500">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
              System 1/2 + Journey Map
            </span>
            <button
              type="button"
              onClick={() => setShowMethod(true)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-white border border-neutral-300 hover:border-neutral-900 text-neutral-800 font-medium transition cursor-pointer"
            >
              <BookOpen className="w-3.5 h-3.5 text-[#E84C1E]" />
              Methodology
            </button>
          </div>
        </div>
      </header>

      <div className="max-w-4xl mx-auto px-5 sm:px-6 py-10 sm:py-14 print:py-0 print:px-0">
        {/* Hero & Search Bar */}
        <section className="mb-10 print:hidden">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white border border-neutral-200/90 text-[11px] font-mono uppercase tracking-wider text-neutral-600 mb-5 shadow-2xs">
            <Terminal className="w-3.5 h-3.5 text-[#E84C1E]" />
            Behavioral UX × Venture Diligence Agent
          </div>

          <h1 className="text-3xl sm:text-5xl font-semibold tracking-tight text-neutral-950 leading-[1.08] mb-4">
            Real Habit vs.{" "}
            <span className="text-neutral-400">Fake Retention.</span>
          </h1>
          <p className="text-neutral-600 text-sm sm:text-base max-w-2xl leading-relaxed mb-7">
            Spreadsheets show churn after it happens. Drop any Indian consumer app below to run a
            stratified behavioral teardown—pinpointing where System 1 habit breaks into System 2
            suspicion and where consumer trust fractures.
          </p>

          {/* Search Container */}
          <form
            onSubmit={(e) => {
              e.preventDefault();
              runDiligence(query);
            }}
            className="bg-white p-1.5 rounded-xl border border-neutral-300/90 shadow-xs focus-within:border-neutral-900 focus-within:ring-4 focus-within:ring-neutral-900/5 transition flex flex-col sm:flex-row gap-1.5"
          >
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-neutral-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Search any app (e.g. Arivihan, Snabbit) or paste Play Store URL..."
                className="w-full pl-10 pr-4 py-2.5 bg-transparent text-sm text-neutral-900 placeholder:text-neutral-400 focus:outline-none"
              />
            </div>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2.5 bg-neutral-950 text-white text-sm font-medium rounded-lg hover:bg-neutral-800 disabled:opacity-60 transition flex items-center justify-center gap-2 cursor-pointer shrink-0"
            >
              {loading ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Analyzing...
                </>
              ) : (
                "Run Diligence"
              )}
            </button>
          </form>

          {/* Quick Benchmarks */}
          <div className="mt-4 flex flex-wrap items-center gap-2">
            <span className="text-xs font-mono text-neutral-400 mr-1">BENCHMARKS:</span>
            {QUICK_APPS.map((app) => (
              <button
                key={app.label}
                type="button"
                disabled={loading}
                onClick={() => runDiligence(app.query)}
                className="group px-3 py-1.5 bg-white border border-neutral-200/90 rounded-lg hover:border-neutral-900 text-xs transition flex items-center gap-2 cursor-pointer disabled:opacity-50"
              >
                <span className="font-medium text-neutral-900">{app.label}</span>
                <span className="text-[10px] font-mono text-neutral-400 group-hover:text-neutral-600">
                  {app.tag}
                </span>
              </button>
            ))}
          </div>

          {error && (
            <div className="mt-5 p-4 bg-red-50 border border-red-200 rounded-xl text-sm text-red-800 flex items-start gap-2.5">
              <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5 text-red-600" />
              <span>{error}</span>
            </div>
          )}
        </section>

        {/* Agent Live Progress State */}
        {loading && (
          <section className="bg-white border border-neutral-200 rounded-2xl p-6 sm:p-8 shadow-xs mb-8">
            <div className="flex items-center gap-2.5 text-xs font-mono uppercase tracking-wider text-[#E84C1E] mb-5">
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
              Agent Running Behavioral Diligence
            </div>
            <div className="space-y-3">
              {AGENT_STEPS.map((step, i) => {
                const isDone = i < stepIdx;
                const isCurrent = i === stepIdx;
                return (
                  <div
                    key={i}
                    className={
                      "flex items-center gap-3 text-sm font-mono transition-opacity " +
                      (isDone
                        ? "text-neutral-400"
                        : isCurrent
                        ? "text-neutral-950 font-medium"
                        : "text-neutral-300")
                    }
                  >
                    <span
                      className={
                        "w-5 h-5 rounded-full flex items-center justify-center text-[10px] border " +
                        (isDone
                          ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                          : isCurrent
                          ? "bg-orange-50 border-orange-300 text-[#E84C1E]"
                          : "border-neutral-200 text-neutral-300")
                      }
                    >
                      {isDone ? "✓" : "0" + (i + 1)}
                    </span>
                    <span>{step}</span>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {/* Empty State: Methodology Preview */}
        {!data && !loading && (
          <section className="mt-8 print:hidden">
            <div className="grid sm:grid-cols-3 gap-4">
              <div className="bg-white/80 border border-neutral-200/80 rounded-xl p-5">
                <div className="text-[11px] font-mono text-[#E84C1E] mb-2">
                  01 / 45-30-25 SPLIT
                </div>
                <h3 className="text-sm font-semibold text-neutral-900 mb-1.5">
                  3★-Weighted Signal
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  5★ reviews are often incentivized; 1★ reviews are frequently OTP bugs. 3★ reviews
                  capture users who want the habit to stick—but hit pricing or UX walls.
                </p>
              </div>
              <div className="bg-white/80 border border-neutral-200/80 rounded-xl p-5">
                <div className="text-[11px] font-mono text-[#E84C1E] mb-2">
                  02 / SYSTEM 1 VS. 2
                </div>
                <h3 className="text-sm font-semibold text-neutral-900 mb-1.5">
                  Habit vs. Trust Tax
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Great consumer apps live in System 1 reflex. Retention dies when hidden fees or
                  autopay traps jolt users into slow, skeptical System 2 deliberation.
                </p>
              </div>
              <div className="bg-white/80 border border-neutral-200/80 rounded-xl p-5">
                <div className="text-[11px] font-mono text-[#E84C1E] mb-2">
                  03 / JOURNEY FRACTURE
                </div>
                <h3 className="text-sm font-semibold text-neutral-900 mb-1.5">
                  Fixable Bug vs. Fatal Break
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Maps where trust breaks across 4 journey stages—separating cheap onboarding fixes
                  from fatal payment or support betrayal that poisons CAC.
                </p>
              </div>
            </div>
            <div className="mt-4 text-right">
              <button
                type="button"
                onClick={() => setShowMethod(true)}
                className="text-xs font-mono text-neutral-500 hover:text-neutral-950 underline underline-offset-4 cursor-pointer"
              >
                Read full behavioral &amp; sampling methodology →
              </button>
            </div>
          </section>
        )}

        {/* Tear-Sheet Document */}
        {data && !loading && (
          <article className="bg-white border border-neutral-200/90 rounded-2xl shadow-sm overflow-hidden print:border-0 print:shadow-none print:rounded-none">
            {/* Document Action Strip */}
            <div className="px-6 sm:px-8 py-3 bg-neutral-50/80 border-b border-neutral-200/80 flex items-center justify-between text-xs print:hidden">
              <div className="flex items-center gap-2 font-mono text-neutral-500">
                <Layers className="w-3.5 h-3.5 text-neutral-400" />
                <span>
                  DILIGENCE MEMO · {data.meta.reviewsAnalyzed} STRATIFIED REVIEWS
                </span>
                <button
                  type="button"
                  onClick={() => setShowMethod(true)}
                  className="text-[#E84C1E] hover:underline ml-1 cursor-pointer"
                >
                  (How?)
                </button>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={copyMarkdown}
                  className="px-2.5 py-1.5 bg-white border border-neutral-200 rounded-md hover:border-neutral-400 text-neutral-700 font-medium flex items-center gap-1.5 transition cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      Copied
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      Copy Markdown
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="px-2.5 py-1.5 bg-white border border-neutral-200 rounded-md hover:border-neutral-400 text-neutral-700 font-medium flex items-center gap-1.5 transition cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  Save PDF
                </button>
              </div>
            </div>

            {/* App Header & Verdict */}
            <div className="p-6 sm:p-8 border-b border-neutral-200/80">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                <div className="flex items-start gap-4">
                  <img
                    src={data.meta.icon}
                    alt={data.meta.title}
                    className="w-16 h-16 rounded-2xl border border-neutral-200/80 object-cover shadow-2xs shrink-0"
                  />
                  <div>
                    <div className="flex items-center gap-2.5 flex-wrap">
                      <h2 className="text-2xl font-semibold tracking-tight text-neutral-950">
                        {data.meta.title}
                      </h2>
                      <span
                        className={
                          "text-xs font-mono font-medium px-2.5 py-0.5 rounded-full border " +
                          badgeStyle(data.analysis.verdict_tag)
                        }
                      >
                        {data.analysis.verdict_tag}
                      </span>
                    </div>
                    <p className="text-xs font-mono text-neutral-500 mt-1.5">
                      {data.meta.developer} · {data.meta.genre} · {data.meta.installs} installs ·{" "}
                      {data.meta.score}★
                    </p>
                  </div>
                </div>
                <a
                  href={data.meta.url}
                  target="_blank"
                  rel="noreferrer"
                  className="text-xs font-mono text-neutral-500 hover:text-neutral-950 inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg border border-neutral-200 hover:border-neutral-400 transition shrink-0 self-start print:hidden"
                >
                  Play Store <ArrowUpRight className="w-3.5 h-3.5" />
                </a>
              </div>

              {/* One-Line Investor Call */}
              <div className="mt-6 p-4 rounded-xl bg-[#FAFAF8] border border-neutral-200/80">
                <div className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 mb-1">
                  Investor Verdict
                </div>
                <p className="text-sm sm:text-base font-medium text-neutral-900 leading-snug">
                  {data.analysis.one_line_verdict}
                </p>
              </div>
            </div>

            {/* Visual Score Strip */}
            <div className="grid sm:grid-cols-3 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200/80 border-b border-neutral-200/80 bg-neutral-50/40">
              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                    Habit Strength
                  </span>
                  <span className="text-lg font-mono font-semibold text-neutral-950">
                    {data.analysis.scores.habit_strength}
                    <span className="text-xs text-neutral-400">/10</span>
                  </span>
                </div>
                <div className="h-1.5 w-full bg-neutral-200 rounded-full overflow-hidden">
                  <div
                    className={
                      "h-full rounded-full " +
                      scoreBarColor(data.analysis.scores.habit_strength)
                    }
                    style={{ width: data.analysis.scores.habit_strength * 10 + "%" }}
                  />
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                    Willingness to Pay
                  </span>
                  <span className="text-lg font-mono font-semibold text-neutral-950">
                    {data.analysis.scores.willingness_to_pay}
                    <span className="text-xs text-neutral-400">/10</span>
                  </span>
                </div>
                <div className="h-1.5 w-full bg-neutral-200 rounded-full overflow-hidden">
                  <div
                    className={
                      "h-full rounded-full " +
                      scoreBarColor(data.analysis.scores.willingness_to_pay)
                    }
                    style={{ width: data.analysis.scores.willingness_to_pay * 10 + "%" }}
                  />
                </div>
              </div>

              <div className="p-5 sm:p-6">
                <div className="flex items-baseline justify-between mb-2">
                  <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-500">
                    Churn Risk
                  </span>
                  <span className="text-lg font-mono font-semibold text-neutral-950">
                    {data.analysis.scores.churn_risk}
                    <span className="text-xs text-neutral-400">/10</span>
                  </span>
                </div>
                <div className="h-1.5 w-full bg-neutral-200 rounded-full overflow-hidden">
                  <div
                    className={
                      "h-full rounded-full " +
                      scoreBarColor(data.analysis.scores.churn_risk, true)
                    }
                    style={{ width: data.analysis.scores.churn_risk * 10 + "%" }}
                  />
                </div>
              </div>
            </div>

            {/* NEW: Behavioral Lens — System 1 vs. System 2 */}
            {data.analysis.behavioral_lens && (
              <div className="p-6 sm:p-8 border-b border-neutral-200/80 bg-[#FDFCFA]">
                <div className="flex items-center justify-between gap-2 mb-5">
                  <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-2">
                    <Brain className="w-4 h-4 text-neutral-800" />
                    Behavioral Lens · System 1 Habit vs. System 2 Trust Tax
                  </h3>
                  <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-400 hidden sm:inline">
                    UX Research Diagnostic
                  </span>
                </div>

                <div className="grid sm:grid-cols-2 gap-4">
                  <div className="rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-emerald-800 mb-2">
                      <Zap className="w-3.5 h-3.5" />
                      System 1 Pull (Reflex)
                    </div>
                    <p className="text-sm text-neutral-800 leading-relaxed">
                      {data.analysis.behavioral_lens.system1_pull}
                    </p>
                  </div>

                  <div className="rounded-xl border border-orange-200/80 bg-orange-50/40 p-4">
                    <div className="flex items-center gap-1.5 text-[11px] font-mono font-semibold uppercase tracking-wider text-[#C23B13] mb-2">
                      <AlertTriangle className="w-3.5 h-3.5" />
                      System 2 Jolt (Suspicion)
                    </div>
                    <p className="text-sm text-neutral-800 leading-relaxed">
                      {data.analysis.behavioral_lens.system2_jolt}
                    </p>
                  </div>
                </div>

                <div className="mt-4 px-4 py-3 rounded-lg bg-white border border-neutral-200/80 text-xs text-neutral-700 flex items-start gap-2">
                  <span className="font-mono font-semibold uppercase text-neutral-400 shrink-0">
                    Trust Verdict:
                  </span>
                  <span className="font-medium text-neutral-900">
                    {data.analysis.behavioral_lens.trust_tax_verdict}
                  </span>
                </div>
              </div>
            )}

            {/* NEW: 4-Stage Consumer Journey Fracture Map */}
            {data.analysis.journey_fracture_map && data.analysis.journey_fracture_map.length > 0 && (
              <div className="p-6 sm:p-8 border-b border-neutral-200/80">
                <div className="flex items-center justify-between gap-2 mb-5">
                  <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-2">
                    <Activity className="w-4 h-4 text-[#E84C1E]" />
                    Consumer Journey Fracture Map
                  </h3>
                  <span className="text-[10px] font-mono text-neutral-400 hidden sm:inline">
                    WHERE TRUST ACTUALLY BREAKS
                  </span>
                </div>

                <div className="grid sm:grid-cols-4 gap-3">
                  {data.analysis.journey_fracture_map.map((item, idx) => (
                    <div
                      key={idx}
                      className={
                        "rounded-xl p-4 border flex flex-col justify-between transition " +
                        (item.is_primary_fracture
                          ? "bg-orange-50/50 border-[#E84C1E] ring-1 ring-[#E84C1E]/20"
                          : "bg-[#FAFAF8] border-neutral-200/80")
                      }
                    >
                      <div>
                        <div className="flex items-center justify-between gap-1 mb-2.5">
                          <span className="text-[10px] font-mono text-neutral-400">
                            0{idx + 1}
                          </span>
                          <span
                            className={
                              "text-[10px] font-mono font-medium px-2 py-0.5 rounded-full border " +
                              stageStatusStyle(item.status)
                            }
                          >
                            {item.status}
                          </span>
                        </div>
                        <h4 className="text-xs font-semibold text-neutral-950 mb-1.5">
                          {item.stage}
                        </h4>
                        <p className="text-xs text-neutral-600 leading-relaxed">
                          {item.diagnosis}
                        </p>
                      </div>

                      {item.is_primary_fracture && (
                        <div className="mt-3 pt-2 border-t border-orange-200/80 text-[10px] font-mono font-semibold uppercase tracking-wider text-[#E84C1E]">
                          ● Primary Fracture
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Two-Column Synthesis */}
            <div className="grid sm:grid-cols-2 divide-y sm:divide-y-0 sm:divide-x divide-neutral-200/80 border-b border-neutral-200/80">
              <div className="p-6 sm:p-8">
                <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-2 mb-4">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  Real Habit vs. Fake Retention
                </h3>
                <ul className="space-y-3.5 text-sm text-neutral-700 leading-relaxed">
                  {data.analysis.habit_vs_retention.map((item, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="text-xs font-mono text-neutral-400 mt-0.5">
                        0{i + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="p-6 sm:p-8">
                <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-2 mb-4">
                  <Flame className="w-4 h-4 text-[#E84C1E]" />
                  Paywall &amp; Monetization Friction
                </h3>
                <ul className="space-y-3.5 text-sm text-neutral-700 leading-relaxed">
                  {data.analysis.monetization_friction.map((item, i) => (
                    <li key={i} className="flex gap-2.5">
                      <span className="text-xs font-mono text-neutral-400 mt-0.5">
                        0{i + 1}
                      </span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            {/* Silent Churn Drivers + Verbatim Proof */}
            <div className="p-6 sm:p-8 border-b border-neutral-200/80">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-neutral-500 flex items-center gap-2 mb-6">
                <AlertTriangle className="w-4 h-4 text-amber-600" />
                Top Silent Churn Drivers (Verbatim Play Store Proof)
              </h3>
              <div className="space-y-6">
                {data.analysis.silent_churn_drivers.map((item, i) => (
                  <div
                    key={i}
                    className="rounded-xl border border-neutral-200/80 bg-[#FAFAF8] p-5"
                  >
                    <h4 className="font-semibold text-sm text-neutral-950">
                      {i + 1}. {item.driver}
                    </h4>
                    <p className="text-sm text-neutral-600 mt-1.5 leading-relaxed">
                      {item.explanation}
                    </p>
                    <div className="mt-4 grid gap-2.5">
                      {item.verbatim_quotes?.map((q, j) => (
                        <blockquote
                          key={j}
                          className="text-xs text-neutral-700 bg-white border border-neutral-200/80 rounded-lg p-3.5 leading-relaxed"
                        >
                          <p className="italic">&ldquo;{q.text}&rdquo;</p>
                          <div className="mt-2 flex items-center gap-2 text-[11px] font-mono text-neutral-400">
                            <span className="px-1.5 py-0.5 rounded bg-neutral-100 text-neutral-600">
                              {q.stars}★
                            </span>
                            <span>{q.date}</span>
                            <span>· Verified Play Store Review</span>
                          </div>
                        </blockquote>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            </div>

            {/* Founder Diligence Questions */}
            <div className="p-6 sm:p-8 bg-[#121212] text-neutral-100 print:bg-neutral-100 print:text-neutral-900">
              <h3 className="text-xs font-mono font-semibold uppercase tracking-wider text-neutral-400 flex items-center gap-2 mb-5">
                <Sparkles className="w-4 h-4 text-[#E84C1E]" />
                3 Questions I&apos;d Ask the Founder
              </h3>
              <ol className="space-y-4 text-sm leading-relaxed">
                {data.analysis.founder_questions.map((q, i) => (
                  <li key={i} className="flex gap-3.5">
                    <span className="text-[#E84C1E] font-mono font-semibold shrink-0">
                      Q{i + 1}
                    </span>
                    <span className="text-neutral-200 print:text-neutral-800">{q}</span>
                  </li>
                ))}
              </ol>
              <div className="mt-7 pt-4 border-t border-neutral-800 text-[11px] font-mono text-neutral-500 flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <span>
                  Sample: {data.meta.reviewsAnalyzed} stratified reviews ·{" "}
                  {new Date(data.meta.generatedAt).toLocaleDateString("en-IN", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
                <span>HabitCheck · Built by Abhinav Ghosh</span>
              </div>
            </div>
          </article>
        )}

        {/* Footer */}
        <footer className="mt-12 pt-6 border-t border-neutral-200/80 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-neutral-500 font-mono print:hidden">
          <span>Built by Abhinav Ghosh · Bengaluru</span>
          <button
            type="button"
            onClick={() => setShowMethod(true)}
            className="hover:text-neutral-900 underline underline-offset-4 cursor-pointer"
          >
            Why 100 Stratified Reviews &amp; System 1/2?
          </button>
        </footer>
      </div>

      {/* Methodology Modal */}
      {showMethod && (
        <div
          className="fixed inset-0 z-50 bg-neutral-950/50 backdrop-blur-xs flex items-center justify-center p-4 print:hidden"
          onClick={() => setShowMethod(false)}
        >
          <div
            className="bg-white border border-neutral-200 rounded-2xl max-w-2xl w-full max-h-[85vh] overflow-y-auto shadow-xl"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="sticky top-0 bg-white/95 backdrop-blur-sm px-6 py-4 border-b border-neutral-200 flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-4 h-4 text-[#E84C1E]" />
                <h2 className="text-sm font-semibold tracking-tight uppercase">
                  Research &amp; Behavioral Methodology
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setShowMethod(false)}
                className="p-1.5 rounded-lg hover:bg-neutral-100 text-neutral-500 cursor-pointer"
                aria-label="Close methodology"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-6 space-y-6 text-sm text-neutral-700 leading-relaxed">
              {/* Section 1: Stratified Sampling */}
              <div>
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#E84C1E] mb-1.5">
                  01 / How the 100-Review Sample Is Built
                </div>
                <p className="text-neutral-600 mb-4">
                  Pulling the &ldquo;latest 100 reviews&rdquo; randomly mostly captures one-word
                  5★ praise and incentivized ratings. Instead, HabitCheck runs{" "}
                  <strong className="text-neutral-900">
                    3 parallel Play Store queries (India, English, sorted by Newest)
                  </strong>{" "}
                  to construct a deliberate 100-review stratified sample:
                </p>

                <div className="h-3 w-full rounded-full overflow-hidden flex mb-3 border border-neutral-200">
                  <div className="bg-amber-500 h-full" style={{ width: "45%" }} />
                  <div className="bg-[#E84C1E] h-full" style={{ width: "30%" }} />
                  <div className="bg-emerald-600 h-full" style={{ width: "25%" }} />
                </div>

                <div className="grid sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3 rounded-xl bg-amber-50/70 border border-amber-200/80">
                    <div className="font-mono font-semibold text-amber-900 mb-1">
                      45% · Three-Star (3★)
                    </div>
                    <p className="text-amber-900/80">
                      Highest signal-to-noise band. Captures engaged users who want the habit to
                      work but hit pricing, paywall, or UX friction.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-orange-50/70 border border-orange-200/80">
                    <div className="font-mono font-semibold text-orange-900 mb-1">
                      30% · One-Star (1★)
                    </div>
                    <p className="text-orange-900/80">
                      Exposes hard dealbreakers: UPI Autopay renewal traps, cancellation dark
                      patterns, failed refunds, and core reliability breaks.
                    </p>
                  </div>
                  <div className="p-3 rounded-xl bg-emerald-50/70 border border-emerald-200/80">
                    <div className="font-mono font-semibold text-emerald-900 mb-1">
                      25% · Five-Star (5★)
                    </div>
                    <p className="text-emerald-900/80">
                      Tests for &ldquo;Real Habit vs. Subsidy&rdquo;—checking whether lovers praise
                      core utility or just discounts, referrals, and freebies.
                    </p>
                  </div>
                </div>
              </div>

              {/* Section 2: Behavioral Lens */}
              <div className="pt-4 border-t border-neutral-200">
                <div className="text-[11px] font-mono uppercase tracking-wider text-[#E84C1E] mb-1.5">
                  02 / Behavioral UX Frameworks (Why Not Plain Sentiment?)
                </div>
                <ul className="space-y-2.5 text-xs text-neutral-600">
                  <li className="flex gap-2">
                    <span className="font-mono text-neutral-400">•</span>
                    <span>
                      <strong className="text-neutral-800">System 1 vs. System 2 Friction:</strong>{" "}
                      Durable consumer habits operate in System 1 (fast, effortless reflex). Churn
                      accelerates when hidden fees, aggressive paywalls, or broken promises jolt
                      users into System 2 (slow skepticism and betrayal aversion).
                    </span>
                  </li>
                  <li className="flex gap-2">
                    <span className="font-mono text-neutral-400">•</span>
                    <span>
                      <strong className="text-neutral-800">4-Stage Journey Fracture Map:</strong>{" "}
                      Not all 1-star complaints are equal. A fracture at{" "}
                      <em>Onboarding</em> is a cheap UX fix; a fracture at{" "}
                      <em>Paywall</em> or <em>Recovery &amp; Trust</em> poisons organic
                      word-of-mouth and permanently inflates CAC.
                    </span>
                  </li>
                </ul>
              </div>

              {/* Section 3: Limitations */}
              <div className="pt-4 border-t border-neutral-200">
                <div className="text-[11px] font-mono uppercase tracking-wider text-neutral-500 mb-1.5">
                  03 / Noise Filtering &amp; Honest Limitations (v1)
                </div>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  Reviews under 20 characters (&ldquo;Nice app&rdquo;) are stripped before
                  synthesis, and the LLM runs at temperature{" "}
                  <code className="font-mono bg-neutral-100 px-1 rounded">0.2</code> with strict
                  verbatim quote grounding. Play Store data captures ~95% of Indian mass-consumer
                  volume but skews away from iOS-only affluent niches and reflects a vocal
                  minority. HabitCheck is built as a{" "}
                  <strong className="text-neutral-800">
                    fast hypothesis generator before a founder call
                  </strong>
                  —not a substitute for cohort retention curves.
                </p>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
