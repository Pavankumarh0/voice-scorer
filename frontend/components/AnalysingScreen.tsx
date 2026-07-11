"use client";

import { useEffect, useState } from "react";
import { GenerativeArtScene } from "@/components/ui/anomalous-matter-hero";

const STEPS = [
  "Transcribing your speech…",
  "Scoring words and phonemes…",
  "Assessing fluency & prosody…",
  "Writing your coaching tips…",
];

export default function AnalysingScreen() {
  const [i, setI] = useState(0);
  useEffect(() => {
    const t = setInterval(() => setI((p) => (p + 1) % STEPS.length), 1800);
    return () => clearInterval(t);
  }, []);

  return (
    <div className="flex flex-col items-center justify-center py-16 text-center">
      <div className="relative h-44 w-44 overflow-hidden rounded-full">
        <GenerativeArtScene color="#8E93D6" />
      </div>
      <p className="mt-8 text-xl font-semibold text-ink">
        Analysing your pronunciation
      </p>
      <p className="mt-2 min-h-[1.25rem] text-sm text-ink-soft">{STEPS[i]}</p>
      <p className="mt-6 max-w-xs text-xs leading-relaxed text-ink-soft/70">
        This can take a few seconds — longer if the server is waking up from idle.
      </p>
    </div>
  );
}
