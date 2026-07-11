"use client";

import type { ScoreResponse } from "@/lib/types";

function scoreTone(v: number): string {
  if (v >= 80) return "text-sev-good";
  if (v >= 65) return "text-sev-minor";
  if (v >= 45) return "text-sev-moderate";
  return "text-sev-severe";
}

function Bubble({ label, value }: { label: string; value: number }) {
  return (
    <div className="flex flex-col items-center justify-center rounded-2xl bg-white/55 px-3 py-4 text-center">
      <span className={`text-2xl font-bold ${scoreTone(value)}`}>
        {Math.round(value)}
      </span>
      <span className="mt-1 text-[11px] font-medium uppercase tracking-wide text-ink-soft">
        {label}
      </span>
    </div>
  );
}

export default function ScoreOverview({ data }: { data: ScoreResponse }) {
  return (
    <div className="frost rise rounded-2xl p-7 shadow-card">
      <p className="text-sm text-ink-soft">Overall pronunciation</p>
      <div className="mt-1 flex items-end gap-3">
        <span className="text-7xl font-bold leading-none tracking-tight text-ink">
          {Math.round(data.overall)}
        </span>
        <span className="mb-2 text-2xl font-medium text-ink-soft">/100</span>
        <span className="mb-2 ml-auto rounded-full bg-white/60 px-3 py-1 text-xs font-medium text-ink-soft">
          {data.scripted ? "Scripted" : "Unscripted"}
        </span>
      </div>

      <div className="mt-6 grid grid-cols-3 gap-3">
        <Bubble label="Accuracy" value={data.accuracy} />
        <Bubble label="Completeness" value={data.completeness} />
        <Bubble label="Fluency" value={data.fluency} />
      </div>
    </div>
  );
}
