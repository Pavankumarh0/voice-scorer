"use client";

import { useState } from "react";
import ScorerHero from "@/components/ScorerHero";
import ConsentGate from "@/components/ConsentGate";
import Uploader from "@/components/Uploader";
import AnalysingScreen from "@/components/AnalysingScreen";
import ScoreOverview from "@/components/ScoreOverview";
import Transcript from "@/components/Transcript";
import ProsodyPanel from "@/components/ProsodyPanel";
import CoachingPanel from "@/components/CoachingPanel";
import { scoreAudio } from "@/lib/api";
import type { ScoreResponse } from "@/lib/types";

type Step = "landing" | "upload" | "analysing" | "result";

function BrandBar() {
  return (
    <div className="flex items-center gap-2 text-ink">
      <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-white">
        ◈
      </span>
      <span className="text-sm font-medium text-ink-soft">
        Pronunciation Scorer
      </span>
    </div>
  );
}

export default function Home() {
  const [step, setStep] = useState<Step>("landing");
  const [consented, setConsented] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScoreResponse | null>(null);

  async function handleSubmit(file: File, referenceText: string) {
    setError(null);
    setResult(null);
    setStep("analysing");
    try {
      const data = await scoreAudio(file, referenceText);
      setResult(data);
      setStep("result");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
      setStep("upload"); // back to the form so they can retry
    }
  }

  function scoreAnother() {
    setResult(null);
    setError(null);
    setStep("upload");
  }

  // --- Landing: full-screen animated hero with the CTA ---
  if (step === "landing") {
    return (
      <main className="min-h-screen">
        <ScorerHero onStart={() => setStep("upload")} />
      </main>
    );
  }

  // --- Analysing: dedicated loading screen ---
  if (step === "analysing") {
    return (
      <main className="mx-auto flex min-h-screen w-full max-w-2xl flex-col px-5 py-10">
        <BrandBar />
        <div className="flex flex-1 items-center justify-center">
          <AnalysingScreen />
        </div>
      </main>
    );
  }

  // --- Upload / Result ---
  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-5 py-10">
      <div className="flex items-center justify-between">
        <BrandBar />
        {step === "upload" && (
          <button
            type="button"
            onClick={() => setStep("landing")}
            className="text-sm font-medium text-ink-soft transition hover:text-ink"
          >
            ← Home
          </button>
        )}
      </div>

      {step === "upload" && (
        <>
          {error && (
            <div className="mx-auto w-full max-w-2xl rounded-2xl border border-sev-severe/40 bg-sev-severe/10 p-4 text-sm text-ink">
              {error}
            </div>
          )}
          {/* Desktop: terms on the left, upload/record card on the right. */}
          <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
            <ConsentGate checked={consented} onChange={setConsented} />
            <Uploader
              disabled={!consented}
              loading={false}
              onSubmit={handleSubmit}
            />
          </div>
        </>
      )}

      {step === "result" && result && (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
          <ScoreOverview data={result} />
          {result.coaching && <CoachingPanel coaching={result.coaching} />}
          <Transcript words={result.words} />
          <ProsodyPanel data={result} />
          <button
            type="button"
            onClick={scoreAnother}
            className="mx-auto mt-1 rounded-full bg-white/60 px-6 py-3 text-sm font-semibold text-ink shadow-card transition hover:bg-white/80"
          >
            Score another clip
          </button>
        </div>
      )}

      <footer className="mt-auto pt-8 text-center text-xs text-ink-soft/80">
        No account · No storage · Processed in India. Powered by Azure AI Speech
        &amp; OpenAI.
      </footer>
    </main>
  );
}
