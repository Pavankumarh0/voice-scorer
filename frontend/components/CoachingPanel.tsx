"use client";

import type { Coaching } from "@/lib/types";

export default function CoachingPanel({ coaching }: { coaching: Coaching }) {
  return (
    <div className="frost rise rounded-2xl p-6 shadow-card">
      <div className="flex items-center gap-2">
        <span className="grid h-7 w-7 place-items-center rounded-lg bg-card-lavender text-ink">
          ✦
        </span>
        <h2 className="text-lg font-semibold text-ink">Your coach says</h2>
      </div>

      {coaching.summary && (
        <p className="mt-3 text-sm leading-relaxed text-ink">{coaching.summary}</p>
      )}

      {coaching.tips.length > 0 && (
        <ul className="mt-4 space-y-3">
          {coaching.tips.map((tip, i) => (
            <li
              key={i}
              className="rounded-xl bg-white/55 p-4"
            >
              <p className="text-sm font-semibold text-ink">{tip.title}</p>
              <p className="mt-1 text-sm leading-relaxed text-ink-soft">
                {tip.detail}
              </p>
            </li>
          ))}
        </ul>
      )}

      <p className="mt-4 text-xs text-ink-soft/80">
        AI-generated from your scores and flagged words. Guidance, not a
        guarantee.
      </p>
    </div>
  );
}
