"use client";

import type { ScoreResponse } from "@/lib/types";

function Meter({
  label,
  value,
  hint,
}: {
  label: string;
  value: number;
  hint: string;
}) {
  const pct = Math.max(0, Math.min(100, value));
  const tone =
    pct >= 80
      ? "bg-sev-good"
      : pct >= 65
      ? "bg-sev-minor"
      : pct >= 45
      ? "bg-sev-moderate"
      : "bg-sev-severe";

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <span className="text-sm font-medium text-ink">{label}</span>
        <span className="text-sm font-semibold text-ink">
          {Math.round(value)}
        </span>
      </div>
      <div className="mt-2 h-2.5 w-full overflow-hidden rounded-full bg-white/50">
        <div
          className={`h-full rounded-full ${tone} transition-all`}
          style={{ width: `${pct}%` }}
        />
      </div>
      <p className="mt-1.5 text-xs text-ink-soft">{hint}</p>
    </div>
  );
}

export default function ProsodyPanel({ data }: { data: ScoreResponse }) {
  return (
    <div className="frost rise rounded-2xl p-6 shadow-card">
      <h2 className="text-lg font-semibold text-ink">Pacing &amp; intonation</h2>
      <p className="mt-1 text-xs text-ink-soft">
        These reflect how you sound overall, not any single word.
      </p>
      <div className="mt-5 space-y-5">
        <Meter
          label="Fluency"
          value={data.fluency}
          hint="Smoothness — pauses, hesitations, and rhythm."
        />
        <Meter
          label="Prosody"
          value={data.prosody}
          hint="Stress and intonation — sounding natural, not flat."
        />
      </div>
    </div>
  );
}
