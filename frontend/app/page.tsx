"use client";

import { useState } from "react";
import ConsentGate from "@/components/ConsentGate";
import Uploader from "@/components/Uploader";
import ScoreOverview from "@/components/ScoreOverview";
import Transcript from "@/components/Transcript";
import ProsodyPanel from "@/components/ProsodyPanel";
import { scoreAudio } from "@/lib/api";
import type { ScoreResponse } from "@/lib/types";

export default function Home() {
  const [consented, setConsented] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<ScoreResponse | null>(null);

  async function handleSubmit(file: File, referenceText: string) {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const data = await scoreAudio(file, referenceText);
      setResult(data);
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setResult(null);
    setError(null);
  }

  return (
    <main className="mx-auto flex min-h-screen w-full max-w-5xl flex-col gap-6 px-5 py-10 sm:py-16">
      {/* Header */}
      <header className="max-w-2xl">
        <div className="flex items-center gap-2 text-ink">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-white">
            ◈
          </span>
          <span className="text-sm font-medium text-ink-soft">
            Pronunciation Scorer
          </span>
        </div>
        <h1 className="mt-6 text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
          How clear is
          <br />
          your <span className="font-bold">English</span>?
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-ink-soft">
          Upload a 30–45 second clip. Get an overall score plus the exact words
          and sounds to work on. Your audio is scored, then deleted — nothing is
          kept.
        </p>
      </header>

      {!result && (
        // Desktop: terms on the left, upload/record card on the right.
        // Mobile: stacked (terms first, then the card).
        <div className="grid gap-5 lg:grid-cols-2 lg:items-start">
          <ConsentGate checked={consented} onChange={setConsented} />
          <Uploader
            disabled={!consented}
            loading={loading}
            onSubmit={handleSubmit}
          />
        </div>
      )}

      {error && (
        <div className="mx-auto w-full max-w-2xl rounded-2xl border border-sev-severe/40 bg-sev-severe/10 p-4 text-sm text-ink">
          {error}
        </div>
      )}

      {result && (
        <div className="mx-auto flex w-full max-w-2xl flex-col gap-5">
          <ScoreOverview data={result} />
          <Transcript words={result.words} />
          <ProsodyPanel data={result} />
          <button
            type="button"
            onClick={reset}
            className="mx-auto mt-1 rounded-full bg-white/60 px-6 py-3 text-sm font-semibold text-ink shadow-card transition hover:bg-white/80"
          >
            Score another clip
          </button>
        </div>
      )}

      <footer className="mt-auto pt-8 text-center text-xs text-ink-soft/80">
        No account · No storage · Processed in India. Powered by Azure AI Speech.
      </footer>
    </main>
  );
}
