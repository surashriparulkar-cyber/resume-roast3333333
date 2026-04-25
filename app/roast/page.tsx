"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { RoastResponse } from "@/types";

const SCORE_LABELS: Record<string, string> = {
  clarity: "Clarity",
  impact: "Impact",
  formatting: "Formatting",
  keywords: "Keywords",
  ats: "ATS",
};

function ScoreBar({ label, value }: { label: string; value: number }) {
  const pct = (value / 10) * 100;
  const color = value >= 7 ? "#4ade80" : value >= 4 ? "#facc15" : "#ff6b6b";

  return (
    <div className="flex flex-col gap-1">
      <div className="flex justify-between text-sm">
        <span className="text-white/70">{label}</span>
        <span className="font-bold" style={{ color }}>
          {value}/10
        </span>
      </div>
      <div
        className="w-full rounded-full h-2"
        style={{ backgroundColor: "rgba(255,255,255,0.08)" }}
      >
        <div
          className="h-2 rounded-full transition-all"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function RoastPage() {
  const router = useRouter();
  const [result, setResult] = useState<RoastResponse | null>(null);

  useEffect(() => {
    const raw = sessionStorage.getItem("roastResult");
    if (!raw) {
      router.replace("/");
      return;
    }
    try {
      setResult(JSON.parse(raw));
    } catch {
      router.replace("/");
    }
  }, [router]);

  if (!result) return null;

  const { roast, score, improvements, vibe } = result;
  const overallColor =
    score.overall >= 7 ? "#4ade80" : score.overall >= 4 ? "#facc15" : "#ff6b6b";

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "#1a1a1a", color: "#ffffff" }}
    >
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <button
          onClick={() => router.push("/")}
          className="text-2xl font-black tracking-tight transition-opacity hover:opacity-80"
          style={{ color: "#ff6b6b" }}
        >
          🔥 RoastMyResume
        </button>
        <button
          onClick={() => router.push("/")}
          className="text-sm font-medium px-4 py-2 rounded-lg transition-colors"
          style={{
            backgroundColor: "rgba(255,255,255,0.06)",
            color: "rgba(255,255,255,0.6)",
          }}
        >
          Roast another
        </button>
      </header>

      <main className="flex-1 px-6 py-12">
        <div className="max-w-2xl mx-auto flex flex-col gap-8">

          {/* Opening roast */}
          <div
            className="rounded-2xl p-6"
            style={{
              backgroundColor: "rgba(255,107,107,0.08)",
              border: "1px solid rgba(255,107,107,0.2)",
            }}
          >
            <p className="text-xl font-semibold leading-relaxed" style={{ color: "#ff6b6b" }}>
              🔥 {roast}
            </p>
          </div>

          {/* Score card */}
          <div
            className="rounded-2xl p-6 flex flex-col gap-6"
            style={{ backgroundColor: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.08)" }}
          >
            {/* Overall */}
            <div className="flex items-center justify-between">
              <span className="text-lg font-bold text-white/80">Overall Score</span>
              <span
                className="text-4xl font-black"
                style={{ color: overallColor }}
              >
                {score.overall}<span className="text-xl text-white/40">/10</span>
              </span>
            </div>

            {/* Breakdown */}
            <div className="flex flex-col gap-3">
              {Object.entries(score.breakdown).map(([key, val]) => (
                <ScoreBar key={key} label={SCORE_LABELS[key] ?? key} value={val} />
              ))}
            </div>
          </div>

          {/* Improvements */}
          <div className="flex flex-col gap-4">
            <h2 className="text-lg font-bold text-white/80">5 Things to Fix — Now</h2>
            {improvements.map((imp) => (
              <div
                key={imp.number}
                className="rounded-2xl p-5 flex flex-col gap-3"
                style={{
                  backgroundColor: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <div className="flex items-start gap-3">
                  <span
                    className="flex-shrink-0 w-6 h-6 rounded-full flex items-center justify-center text-xs font-bold"
                    style={{ backgroundColor: "rgba(255,107,107,0.15)", color: "#ff6b6b" }}
                  >
                    {imp.number}
                  </span>
                  <p className="font-semibold text-white/90">{imp.title}</p>
                </div>

                <div className="flex flex-col gap-2 pl-9">
                  <div
                    className="rounded-lg p-3 text-sm"
                    style={{ backgroundColor: "rgba(255,107,107,0.06)", color: "rgba(255,255,255,0.5)" }}
                  >
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "#ff6b6b" }}>
                      Before
                    </span>
                    <p className="mt-1 italic">&ldquo;{imp.before}&rdquo;</p>
                  </div>
                  <div
                    className="rounded-lg p-3 text-sm"
                    style={{ backgroundColor: "rgba(74,222,128,0.06)", color: "rgba(255,255,255,0.7)" }}
                  >
                    <span className="text-xs font-bold uppercase tracking-wider" style={{ color: "#4ade80" }}>
                      After
                    </span>
                    <p className="mt-1">{imp.after}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>

          {/* Vibe check */}
          <div
            className="rounded-2xl p-6"
            style={{
              backgroundColor: "rgba(255,255,255,0.03)",
              border: "1px solid rgba(255,255,255,0.08)",
            }}
          >
            <h2 className="text-sm font-bold uppercase tracking-wider text-white/40 mb-3">
              Vibe Check
            </h2>
            <p className="text-white/70 leading-relaxed">{vibe}</p>
          </div>

          {/* Roast again CTA */}
          <button
            onClick={() => router.push("/")}
            className="w-full py-4 rounded-xl font-bold text-base tracking-wide transition-opacity hover:opacity-80"
            style={{ backgroundColor: "#ff6b6b", color: "#ffffff" }}
          >
            Roast Another Resume
          </button>

        </div>
      </main>

      <footer
        className="py-5 text-center text-sm"
        style={{ color: "rgba(255,255,255,0.25)" }}
      >
        Made with <span style={{ color: "#ff6b6b" }}>Claude Code</span>
      </footer>
    </div>
  );
}
