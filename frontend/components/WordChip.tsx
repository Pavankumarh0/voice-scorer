"use client";

import { useState } from "react";
import type { Word } from "@/lib/types";
import {
  isFlagged,
  severityOf,
  severityStyles,
  weakestPhonemes,
} from "@/lib/severity";

export default function WordChip({ word }: { word: Word }) {
  const [open, setOpen] = useState(false);
  const flagged = isFlagged(word);

  if (!flagged) {
    // Clear words render as plain inline text — keeps the transcript readable.
    return <span className="text-ink">{word.word}</span>;
  }

  const sev = severityOf(word);
  const styles = severityStyles[sev];
  const weak = weakestPhonemes(word);
  const hasDetail = weak.length > 0;

  return (
    <span className="relative inline-block">
      <button
        type="button"
        onClick={() => hasDetail && setOpen((o) => !o)}
        className={`inline-flex items-center gap-1.5 rounded-lg border px-1.5 py-0.5 align-baseline ${styles.chip} ${
          hasDetail ? "cursor-pointer" : "cursor-default"
        }`}
        title={`${styles.label}${word.error_type !== "None" && word.error_type !== "Mispronunciation" ? ` · ${word.error_type}` : ""}`}
      >
        <span className={`inline-block h-1.5 w-1.5 rounded-full ${styles.dot}`} />
        {word.word}
      </button>

      {open && hasDetail && (
        <span className="absolute left-0 top-full z-10 mt-1 block w-56 rounded-xl bg-ink p-3 text-white shadow-soft">
          <span className="block text-xs font-medium text-white/70">
            {styles.label} · accuracy {Math.round(word.accuracy)}
          </span>
          <span className="mt-2 block text-[11px] uppercase tracking-wide text-white/50">
            Weakest sounds
          </span>
          <span className="mt-1 flex flex-wrap gap-1.5">
            {weak.map((p, i) => (
              <span
                key={`${p.phoneme}-${i}`}
                className="inline-flex items-center gap-1 rounded-md bg-white/10 px-2 py-1 text-xs"
              >
                <span className="font-mono">/{p.phoneme}/</span>
                <span className="text-white/60">{Math.round(p.accuracy)}</span>
              </span>
            ))}
          </span>
        </span>
      )}
    </span>
  );
}
