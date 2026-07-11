"use client";

import { GenerativeArtScene } from "@/components/ui/anomalous-matter-hero";

/**
 * App hero: reuses the AnomalousMatterHero's generative WebGL orb, restyled to
 * the pastel theme — lavender orb on the blush page, bounded height, and the
 * scorer's own copy. Fades into the page so the upload flow sits right below.
 */
export default function ScorerHero({ onStart }: { onStart?: () => void }) {
  return (
    <section className="relative w-full h-screen min-h-[520px] overflow-hidden">
      <GenerativeArtScene color="#8E93D6" />

      {/* Blend the canvas into the blush background at the edges. */}
      <div className="pointer-events-none absolute inset-0 z-10 bg-gradient-to-b from-blush/40 via-transparent to-blush" />

      <div className="relative z-20 mx-auto flex h-full max-w-5xl flex-col justify-end px-5 pb-10">
        <div className="flex items-center gap-2 text-ink">
          <span className="grid h-9 w-9 place-items-center rounded-xl bg-ink text-white">
            ◈
          </span>
          <span className="text-sm font-medium text-ink-soft">
            Pronunciation Scorer
          </span>
        </div>

        <h1 className="animate-fade-in-long mt-4 text-4xl font-semibold leading-tight tracking-tight text-ink sm:text-5xl">
          How clear is
          <br />
          your <span className="font-bold">English</span>?
        </h1>
        <p className="mt-3 max-w-xl text-sm leading-relaxed text-ink-soft">
          Upload or record a 30–45 second clip. Get an overall score plus the
          exact words and sounds to work on, and AI coaching tips. Your audio is
          scored, then deleted — nothing is kept.
        </p>

        {onStart && (
          <button
            type="button"
            onClick={onStart}
            className="mt-6 inline-flex w-fit items-center gap-2 rounded-full bg-ink px-7 py-3.5 text-sm font-semibold text-white shadow-soft transition hover:bg-ink/90"
          >
            Check my pronunciation
            <span aria-hidden>→</span>
          </button>
        )}
      </div>
    </section>
  );
}
