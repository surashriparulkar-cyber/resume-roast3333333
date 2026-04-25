"use client";

import { useState, useRef, useCallback } from "react";
import { RoastResponse, HistoryEntry } from "@/types";

const ACCEPTED_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const ACCEPTED_EXTENSIONS = ".pdf,.jpg,.jpeg,.png";
const MAX_SIZE_BYTES = 10 * 1024 * 1024;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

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
        <span className="text-white/60">{label}</span>
        <span className="font-bold" style={{ color }}>{value}/10</span>
      </div>
      <div className="w-full rounded-full h-1.5" style={{ backgroundColor: "rgba(255,255,255,0.08)" }}>
        <div
          className="h-1.5 rounded-full"
          style={{ width: `${pct}%`, backgroundColor: color }}
        />
      </div>
    </div>
  );
}

export default function Home() {
  const [file, setFile] = useState<File | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [error, setError] = useState("");
  const [loadingMsg, setLoadingMsg] = useState("");
  const [result, setResult] = useState<RoastResponse | null>(null);
  const [showHistory, setShowHistory] = useState(false);
  const [history, setHistory] = useState<HistoryEntry[] | null>(null);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historicalEntry, setHistoricalEntry] = useState<HistoryEntry | null>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  const loadHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      const res = await fetch("/api/history");
      const data = await res.json();
      setHistory(res.ok ? data : []);
    } catch {
      setHistory([]);
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  function handleFile(f: File) {
    setError("");
    setResult(null);

    if (!ACCEPTED_TYPES.includes(f.type)) {
      setError("Only PDF, JPG, and PNG files are accepted.");
      return;
    }
    if (f.size > MAX_SIZE_BYTES) {
      setError(`File too large. Maximum size is 10 MB (yours is ${formatBytes(f.size)}).`);
      return;
    }
    setFile(f);
  }

  function clearFile(e?: React.MouseEvent) {
    e?.stopPropagation();
    setFile(null);
    setError("");
    setResult(null);
    setHistoricalEntry(null);
    setShowHistory(false);
    if (inputRef.current) inputRef.current.value = "";
  }

  function onDragOver(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(true);
  }
  function onDragLeave(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
  }
  function onDrop(e: React.DragEvent) {
    e.preventDefault();
    setIsDragging(false);
    const f = e.dataTransfer.files[0];
    if (f) handleFile(f);
  }

  async function handleRoast() {
    if (!file || loadingMsg) return;

    setError("");
    setResult(null);
    setLoadingMsg("Analyzing your resume...");

    try {
      const formData = new FormData();
      formData.append("file", file);

      const res = await fetch("/api/roast", { method: "POST", body: formData });
      const data = await res.json();

      if (!res.ok) {
        setError(data.error ?? "Something went wrong. Please try again.");
        return;
      }

      setResult(data as RoastResponse);
    } catch {
      setError("Network error. Please check your connection and try again.");
    } finally {
      setLoadingMsg("");
    }
  }

  const isLoading = !!loadingMsg;
  const overallColor = result
    ? result.score.overall >= 7 ? "#4ade80" : result.score.overall >= 4 ? "#facc15" : "#ff6b6b"
    : "#ff6b6b";

  return (
    <div
      className="min-h-screen flex flex-col"
      style={{ backgroundColor: "#1a1a1a", color: "#ffffff" }}
    >
      {/* Header */}
      <header className="flex items-center justify-between px-6 py-4 border-b border-white/10">
        <button
          onClick={clearFile}
          className="text-2xl font-black tracking-tight hover:opacity-80 transition-opacity"
          style={{ color: "#ff6b6b" }}
        >
          🔥 RoastMyResume
        </button>
        <button
          onClick={() => {
            if (!showHistory) loadHistory();
            setShowHistory((v) => !v);
            setResult(null);
            setHistoricalEntry(null);
          }}
          className="flex items-center gap-2 text-sm font-medium px-3 py-1.5 rounded-lg transition-colors"
          style={{
            color: showHistory ? "#ff6b6b" : "rgba(255,255,255,0.5)",
            backgroundColor: showHistory ? "rgba(255,107,107,0.1)" : "transparent",
            border: `1px solid ${showHistory ? "rgba(255,107,107,0.3)" : "rgba(255,255,255,0.1)"}`,
          }}
        >
          🕐 History
        </button>
      </header>

      <main className="flex-1 flex flex-col items-center px-6 py-16">
        <div className="w-full max-w-xl flex flex-col gap-10">

          {/* History panel */}
          {showHistory && !result && (
            <div className="w-full flex flex-col gap-4">
              <h2 className="font-bold text-white/80 text-lg">Roast History</h2>

              {historyLoading && (
                <div className="flex items-center justify-center py-12">
                  <span
                    className="w-5 h-5 rounded-full border-2 border-white/30 border-t-white animate-spin"
                    style={{ display: "inline-block" }}
                  />
                </div>
              )}

              {!historyLoading && history && history.length === 0 && (
                <div
                  className="rounded-2xl p-8 text-center text-white/40"
                  style={{ backgroundColor: "rgba(255,255,255,0.03)", border: "1px solid rgba(255,255,255,0.08)" }}
                >
                  No roasts saved yet. Upload a resume to get started!
                </div>
              )}

              {!historyLoading && history && history.length > 0 && (
                <div className="flex flex-col gap-3">
                  {history.map((entry) => {
                    const score = entry.roast_response.score.overall;
                    const scoreColor = score >= 7 ? "#4ade80" : score >= 4 ? "#facc15" : "#ff6b6b";
                    const snippet = entry.resume_text.startsWith("[Image:")
                      ? entry.resume_text
                      : entry.resume_text.slice(0, 100).replace(/\s+/g, " ").trim() + "…";
                    const date = new Date(entry.created_at).toLocaleDateString(undefined, {
                      month: "short", day: "numeric", year: "numeric",
                    });
                    return (
                      <button
                        key={entry.id}
                        onClick={() => {
                          setResult(entry.roast_response);
                          setHistoricalEntry(entry);
                          setShowHistory(false);
                        }}
                        className="w-full text-left rounded-2xl p-4 flex items-center gap-4 transition-colors"
                        style={{
                          backgroundColor: "rgba(255,255,255,0.03)",
                          border: "1px solid rgba(255,255,255,0.08)",
                        }}
                        onMouseEnter={(e) => {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = "rgba(255,255,255,0.06)";
                        }}
                        onMouseLeave={(e) => {
                          (e.currentTarget as HTMLButtonElement).style.backgroundColor = "rgba(255,255,255,0.03)";
                        }}
                      >
                        <span
                          className="flex-shrink-0 w-10 h-10 rounded-full flex items-center justify-center text-sm font-black"
                          style={{ backgroundColor: `${scoreColor}18`, color: scoreColor }}
                        >
                          {score}
                        </span>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm text-white/60 truncate">{snippet}</p>
                          <p className="text-xs text-white/30 mt-0.5">{date}</p>
                        </div>
                        <span className="text-white/20 text-sm flex-shrink-0">›</span>
                      </button>
                    );
                  })}
                </div>
              )}

              <button
                onClick={clearFile}
                className="w-full py-3 rounded-xl font-bold text-sm tracking-wide transition-opacity hover:opacity-80"
                style={{ backgroundColor: "#ff6b6b", color: "#ffffff" }}
              >
                + Roast a New Resume
              </button>
            </div>
          )}

          {/* Hero */}
          {!result && !showHistory && (
            <div className="text-center flex flex-col gap-3">
              <h1 className="text-4xl sm:text-5xl font-black leading-tight tracking-tight">
                Your Resume Deserves{" "}
                <span style={{ color: "#ff6b6b" }}>Brutal Honesty</span>
              </h1>
              <p className="text-lg text-white/50">Upload it. Get roasted. Actually improve.</p>
            </div>
          )}

          {/* Upload + button (hide while results or history are shown) */}
          {!result && !showHistory && (
            <div className="w-full flex flex-col gap-4">
              {/* Drop zone */}
              <div
                role="button"
                tabIndex={0}
                aria-label="Upload resume"
                onClick={() => !isLoading && inputRef.current?.click()}
                onKeyDown={(e) => e.key === "Enter" && !isLoading && inputRef.current?.click()}
                onDragOver={onDragOver}
                onDragLeave={onDragLeave}
                onDrop={onDrop}
                className="relative w-full rounded-2xl flex flex-col items-center justify-center gap-4 select-none transition-colors duration-150 focus:outline-none"
                style={{
                  minHeight: "200px",
                  padding: "32px 24px",
                  border: `2px dashed ${isDragging ? "#ff6b6b" : "rgba(255,255,255,0.18)"}`,
                  backgroundColor: isDragging ? "rgba(255,107,107,0.06)" : "rgba(255,255,255,0.03)",
                  cursor: isLoading ? "not-allowed" : "pointer",
                }}
              >
                <input
                  ref={inputRef}
                  type="file"
                  accept={ACCEPTED_EXTENSIONS}
                  className="hidden"
                  onChange={(e) => {
                    const f = e.target.files?.[0];
                    if (f) handleFile(f);
                  }}
                />
                <div
                  className="w-14 h-14 rounded-full flex items-center justify-center text-2xl"
                  style={{ backgroundColor: "rgba(255,107,107,0.12)" }}
                >
                  📎
                </div>
                <div className="text-center">
                  <p className="font-semibold text-white/80">
                    Drag your resume here or{" "}
                    <span style={{ color: "#ff6b6b" }}>click to upload</span>
                  </p>
                  <p className="text-sm text-white/35 mt-1">PDF, JPG, PNG — max 10 MB</p>
                </div>
              </div>

              {/* Selected file */}
              {file && (
                <div
                  className="flex items-center justify-between rounded-xl px-4 py-3"
                  style={{
                    backgroundColor: "rgba(255,107,107,0.08)",
                    border: "1px solid rgba(255,107,107,0.2)",
                  }}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="text-xl flex-shrink-0">
                      {file.type === "application/pdf" ? "📄" : "🖼️"}
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-white/90 truncate">{file.name}</p>
                      <p className="text-xs text-white/40">{formatBytes(file.size)}</p>
                    </div>
                  </div>
                  {!isLoading && (
                    <button
                      onClick={clearFile}
                      aria-label="Remove file"
                      className="flex-shrink-0 ml-3 w-7 h-7 rounded-full flex items-center justify-center text-white/40 hover:text-white hover:bg-white/10 transition-colors text-sm font-bold"
                    >
                      ✕
                    </button>
                  )}
                </div>
              )}

              {/* Error */}
              {error && (
                <p className="text-sm text-center px-2" style={{ color: "#ff6b6b" }}>
                  {error}
                </p>
              )}

              {/* CTA */}
              <button
                onClick={handleRoast}
                disabled={!file || isLoading}
                className="w-full py-4 rounded-xl font-bold text-base tracking-wide transition-all duration-200 flex items-center justify-center gap-2"
                style={{
                  backgroundColor: file && !isLoading ? "#ff6b6b" : "rgba(255,255,255,0.06)",
                  color: file && !isLoading ? "#ffffff" : "rgba(255,255,255,0.25)",
                  cursor: file && !isLoading ? "pointer" : "not-allowed",
                }}
              >
                {isLoading ? (
                  <>
                    <span
                      className="w-4 h-4 rounded-full border-2 border-white/30 border-t-white animate-spin"
                      style={{ display: "inline-block" }}
                    />
                    {loadingMsg}
                  </>
                ) : (
                  "Roast My Resume"
                )}
              </button>
            </div>
          )}

          {/* ── Results ── */}
          {result && (
            <div className="w-full flex flex-col gap-6">
              {/* File name / history header */}
              <div className="flex items-center gap-2 text-white/50 text-sm">
                {historicalEntry ? (
                  <>
                    <span>🕐</span>
                    <span className="truncate">
                      {new Date(historicalEntry.created_at).toLocaleDateString(undefined, {
                        month: "short", day: "numeric", year: "numeric", hour: "2-digit", minute: "2-digit",
                      })}
                    </span>
                  </>
                ) : (
                  <>
                    <span>{file?.type === "application/pdf" ? "📄" : "🖼️"}</span>
                    <span className="truncate">{file?.name}</span>
                  </>
                )}
              </div>

              {/* Opening roast */}
              <div
                className="rounded-2xl p-6"
                style={{
                  backgroundColor: "rgba(255,107,107,0.08)",
                  border: "1px solid rgba(255,107,107,0.2)",
                }}
              >
                <p className="text-xl font-bold leading-relaxed" style={{ color: "#ff6b6b" }}>
                  🔥 {result.roast}
                </p>
              </div>

              {/* Score card */}
              <div
                className="rounded-2xl p-6 flex flex-col gap-5"
                style={{
                  backgroundColor: "rgba(255,255,255,0.04)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <div className="flex items-center justify-between">
                  <span className="font-bold text-white/80">Overall Score</span>
                  <span className="text-4xl font-black" style={{ color: overallColor }}>
                    {result.score.overall}
                    <span className="text-xl text-white/40">/10</span>
                  </span>
                </div>
                <div className="flex flex-col gap-3">
                  {Object.entries(result.score.breakdown).map(([key, val]) => (
                    <ScoreBar key={key} label={SCORE_LABELS[key] ?? key} value={val} />
                  ))}
                </div>
              </div>

              {/* Improvements */}
              <div className="flex flex-col gap-3">
                <h2 className="font-bold text-white/80">5 Things to Fix — Now</h2>
                {result.improvements.map((imp) => (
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
                        <span
                          className="text-xs font-bold uppercase tracking-wider"
                          style={{ color: "#ff6b6b" }}
                        >
                          Before
                        </span>
                        <p className="mt-1 italic">&ldquo;{imp.before}&rdquo;</p>
                      </div>
                      <div
                        className="rounded-lg p-3 text-sm"
                        style={{ backgroundColor: "rgba(74,222,128,0.06)", color: "rgba(255,255,255,0.7)" }}
                      >
                        <span
                          className="text-xs font-bold uppercase tracking-wider"
                          style={{ color: "#4ade80" }}
                        >
                          After
                        </span>
                        <p className="mt-1">{imp.after}</p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>

              {/* Vibe */}
              <div
                className="rounded-2xl p-6"
                style={{
                  backgroundColor: "rgba(255,255,255,0.03)",
                  border: "1px solid rgba(255,255,255,0.08)",
                }}
              >
                <p className="text-xs font-bold uppercase tracking-wider text-white/40 mb-3">
                  Vibe Check
                </p>
                <p className="text-white/70 leading-relaxed italic">{result.vibe}</p>
              </div>

              {/* Roast another */}
              <button
                onClick={() => clearFile()}
                className="w-full py-4 rounded-xl font-bold text-base tracking-wide transition-opacity hover:opacity-80"
                style={{ backgroundColor: "#ff6b6b", color: "#ffffff" }}
              >
                Roast Another Resume
              </button>
            </div>
          )}
        </div>
      </main>

      <footer className="py-5 text-center text-sm" style={{ color: "rgba(255,255,255,0.25)" }}>
        Made with <span style={{ color: "#ff6b6b" }}>Claude Code</span>
      </footer>
    </div>
  );
}
