"use client";

import type { Word } from "@/lib/types";
import { isFlagged } from "@/lib/severity";
import WordChip from "./WordChip";

export default function Transcript({ words }: { words: Word[] }) {
  const flaggedCount = words.filter(isFlagged).length;

  return (
    <div className="frost rise rounded-2xl p-6 shadow-card">
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-ink">What you said</h2>
        <span className="text-xs text-ink-soft">
          {flaggedCount === 0
            ? "No issues flagged"
            : `${flaggedCount} word${flaggedCount > 1 ? "s" : ""} to review`}
        </span>
      </div>

      <p className="mt-4 flex flex-wrap items-baseline gap-x-1.5 gap-y-2.5 text-lg leading-relaxed">
        {words.map((w, i) => (
          <WordChip key={`${w.word}-${i}`} word={w} />
        ))}
      </p>

      <p className="mt-5 text-xs text-ink-soft">
        Tap a highlighted word to see its weakest sounds. Colours run from{" "}
        <span className="font-medium text-sev-minor">slightly off</span> to{" "}
        <span className="font-medium text-sev-severe">mispronounced</span>;
        dashed = omitted.
      </p>
    </div>
  );
}
