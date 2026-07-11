import type { Word } from "./types";

export type Severity = "good" | "minor" | "moderate" | "severe" | "omission";

/**
 * A word is "flagged" when it has a real error type or an accuracy below ~60.
 * Omissions are their own visual category (the learner skipped the word).
 */
export function isFlagged(word: Word): boolean {
  return word.error_type !== "None" || word.accuracy < 60;
}

export function severityOf(word: Word): Severity {
  if (word.error_type === "Omission") return "omission";
  if (word.error_type === "Insertion") return "moderate";

  const a = word.accuracy;
  if (a >= 80) return "good";
  if (a >= 65) return "minor";
  if (a >= 45) return "moderate";
  return "severe";
}

// Tailwind-friendly style tokens per severity. Kept as plain strings so the
// classes survive Tailwind's content scan (they appear literally below).
export const severityStyles: Record<
  Severity,
  { chip: string; dot: string; label: string }
> = {
  good: {
    chip: "bg-sev-good/15 text-ink border-sev-good/30",
    dot: "bg-sev-good",
    label: "Clear",
  },
  minor: {
    chip: "bg-sev-minor/25 text-ink border-sev-minor/50",
    dot: "bg-sev-minor",
    label: "Slightly off",
  },
  moderate: {
    chip: "bg-sev-moderate/25 text-ink border-sev-moderate/50",
    dot: "bg-sev-moderate",
    label: "Needs work",
  },
  severe: {
    chip: "bg-sev-severe/25 text-ink border-sev-severe/60",
    dot: "bg-sev-severe",
    label: "Mispronounced",
  },
  omission: {
    chip: "bg-transparent text-ink-soft border-sev-omission/60 border-dashed line-through decoration-sev-omission",
    dot: "bg-sev-omission",
    label: "Omitted",
  },
};

/** Weakest phonemes first, capped, for the expanded word detail. */
export function weakestPhonemes(word: Word, limit = 3) {
  return [...word.phonemes]
    .sort((a, b) => a.accuracy - b.accuracy)
    .slice(0, limit);
}
