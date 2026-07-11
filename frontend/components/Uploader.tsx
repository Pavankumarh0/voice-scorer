"use client";

import { useEffect, useRef, useState } from "react";
import {
  MAX_DURATION,
  MIN_DURATION,
  durationError,
  getAudioDuration,
} from "@/lib/duration";

interface Props {
  disabled: boolean;
  loading: boolean;
  onSubmit: (file: File, referenceText: string) => void;
}

type Mode = "upload" | "record";

export default function Uploader({ disabled, loading, onSubmit }: Props) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [mode, setMode] = useState<Mode>("upload");

  // Shared audio source (from either upload or recording) + its verified length.
  const [file, setFile] = useState<File | null>(null);
  const [duration, setDuration] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [referenceText, setReferenceText] = useState("");
  const [checking, setChecking] = useState(false);

  // Recording state.
  const [recording, setRecording] = useState(false);
  const [elapsed, setElapsed] = useState(0);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const timerRef = useRef<number | null>(null);
  const startTimeRef = useRef(0);
  const finalDurationRef = useRef(0);
  const holdingRef = useRef(false);

  function clearAudio() {
    setFile(null);
    setDuration(null);
    setLocalError(null);
  }

  function switchMode(next: Mode) {
    if (recording) stopRecording();
    setMode(next);
    clearAudio();
    setElapsed(0);
  }

  // ---- Upload path -------------------------------------------------------
  async function handleFile(f: File | null) {
    clearAudio();
    setFile(f);
    if (!f) return;
    setChecking(true);
    try {
      const secs = await getAudioDuration(f);
      setDuration(secs);
      setLocalError(durationError(secs));
    } catch {
      setLocalError("Could not read this audio file. Please try a different one.");
    } finally {
      setChecking(false);
    }
  }

  // ---- Hold-to-speak path ------------------------------------------------
  async function startRecording() {
    if (disabled || loading || recording) return;
    clearAudio();
    setElapsed(0);

    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      setLocalError(
        "Microphone access was blocked. Allow mic permission and try again."
      );
      return;
    }
    streamRef.current = stream;
    chunksRef.current = [];

    const mr = new MediaRecorder(stream);
    mediaRecorderRef.current = mr;

    mr.ondataavailable = (ev) => {
      if (ev.data.size > 0) chunksRef.current.push(ev.data);
    };
    mr.onstop = () => {
      streamRef.current?.getTracks().forEach((t) => t.stop());
      streamRef.current = null;
      const secs = finalDurationRef.current;
      const type = mr.mimeType || "audio/webm";
      const ext = type.includes("mp4")
        ? "mp4"
        : type.includes("ogg")
        ? "ogg"
        : "webm";
      const recorded = new File(chunksRef.current, `recording.${ext}`, { type });
      setFile(recorded);
      setDuration(secs);
      setLocalError(durationError(secs));
      setRecording(false);
    };

    mr.start();
    startTimeRef.current = Date.now();
    setRecording(true);

    // If the user released before the mic was ready, stop immediately.
    if (!holdingRef.current) {
      stopRecording();
      return;
    }

    timerRef.current = window.setInterval(() => {
      const secs = (Date.now() - startTimeRef.current) / 1000;
      finalDurationRef.current = secs;
      setElapsed(secs);
      if (secs >= MAX_DURATION) stopRecording(); // cap at the max length
    }, 100);
  }

  function stopRecording() {
    if (timerRef.current !== null) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
    const mr = mediaRecorderRef.current;
    if (mr && mr.state !== "inactive") {
      finalDurationRef.current = (Date.now() - startTimeRef.current) / 1000;
      mr.stop();
    }
  }

  // Pointer handlers give a natural press-and-hold. Pointer capture keeps the
  // release event even if the finger/cursor drifts off the button.
  function onHoldStart(e: React.PointerEvent) {
    e.preventDefault();
    holdingRef.current = true;
    (e.currentTarget as HTMLElement).setPointerCapture?.(e.pointerId);
    startRecording();
  }
  function onHoldEnd() {
    holdingRef.current = false;
    stopRecording();
  }

  useEffect(() => {
    // Cleanup on unmount.
    return () => {
      if (timerRef.current !== null) clearInterval(timerRef.current);
      streamRef.current?.getTracks().forEach((t) => t.stop());
    };
  }, []);

  const canSubmit =
    !disabled &&
    !loading &&
    !checking &&
    !recording &&
    file !== null &&
    duration !== null &&
    durationError(duration) === null;

  const inWindow = elapsed >= MIN_DURATION && elapsed <= MAX_DURATION;

  return (
    <div
      className={`frost rounded-2xl p-6 shadow-card transition-opacity ${
        disabled ? "pointer-events-none opacity-50" : "opacity-100"
      }`}
    >
      <div className="flex items-baseline justify-between">
        <h2 className="text-lg font-semibold text-ink">Your recording</h2>
        <span className="text-xs text-ink-soft">
          {MIN_DURATION}–{MAX_DURATION}s · English
        </span>
      </div>

      {/* Mode toggle */}
      <div className="mt-4 grid grid-cols-2 gap-1 rounded-full bg-white/45 p-1">
        {(["upload", "record"] as Mode[]).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => switchMode(m)}
            disabled={disabled}
            className={`rounded-full py-2 text-sm font-medium transition ${
              mode === m
                ? "bg-ink text-white shadow-card"
                : "text-ink-soft hover:text-ink"
            }`}
          >
            {m === "upload" ? "Upload file" : "Hold to speak"}
          </button>
        ))}
      </div>

      {mode === "upload" ? (
        <>
          <button
            type="button"
            onClick={() => inputRef.current?.click()}
            disabled={disabled}
            className="mt-4 flex w-full flex-col items-center justify-center gap-2 rounded-xl border-2 border-dashed border-ink-soft/25 bg-white/40 px-4 py-8 text-center transition hover:border-card-lavender hover:bg-white/60"
          >
            <span className="text-2xl">🎧</span>
            <span className="text-sm font-medium text-ink">
              {file ? file.name : "Choose an audio file"}
            </span>
            <span className="text-xs text-ink-soft">
              {checking
                ? "Checking length…"
                : duration !== null
                ? `${duration.toFixed(1)} seconds`
                : "mp3, wav, m4a, ogg…"}
            </span>
          </button>
          <input
            ref={inputRef}
            type="file"
            accept="audio/*"
            className="hidden"
            onChange={(e) => handleFile(e.target.files?.[0] ?? null)}
          />
        </>
      ) : (
        <div className="mt-4 flex flex-col items-center">
          <button
            type="button"
            onPointerDown={onHoldStart}
            onPointerUp={onHoldEnd}
            onPointerCancel={onHoldEnd}
            onContextMenu={(e) => e.preventDefault()}
            disabled={disabled}
            style={{ touchAction: "none" }}
            className={`relative grid h-32 w-32 select-none place-items-center rounded-full text-white transition ${
              recording
                ? inWindow
                  ? "bg-sev-good scale-105"
                  : "bg-sev-severe scale-105"
                : "bg-ink hover:bg-ink/90"
            }`}
          >
            {recording && (
              <span className="absolute inset-0 animate-ping rounded-full bg-white/20" />
            )}
            <span className="relative flex flex-col items-center">
              <span className="text-3xl">🎙️</span>
              <span className="mt-1 text-xs font-medium">
                {recording ? `${elapsed.toFixed(1)}s` : "Hold"}
              </span>
            </span>
          </button>

          {/* Progress toward the valid window */}
          <div className="mt-4 h-2 w-full overflow-hidden rounded-full bg-white/50">
            <div
              className={`h-full rounded-full transition-all ${
                inWindow ? "bg-sev-good" : "bg-card-lavender"
              }`}
              style={{
                width: `${Math.min(100, (elapsed / MAX_DURATION) * 100)}%`,
              }}
            />
          </div>

          <p className="mt-2 text-center text-xs text-ink-soft">
            {recording
              ? elapsed < MIN_DURATION
                ? `Keep holding and speaking — ${Math.ceil(
                    MIN_DURATION - elapsed
                  )}s more to go.`
                : `Great — release any time (auto-stops at ${MAX_DURATION}s).`
              : file
              ? `Recorded ${duration?.toFixed(1)}s. Hold again to redo.`
              : "Press and hold, speak English for 30–45s, then release."}
          </p>
        </div>
      )}

      {/* Optional reference text (shared by both modes) */}
      <label className="mt-5 block">
        <span className="text-sm font-medium text-ink">
          What were you trying to say?{" "}
          <span className="font-normal text-ink-soft">(optional)</span>
        </span>
        <textarea
          value={referenceText}
          onChange={(e) => setReferenceText(e.target.value)}
          disabled={disabled}
          rows={3}
          placeholder="Type the text you read — scoring is more precise when you do. Leave blank to score freely."
          className="mt-2 w-full resize-none rounded-xl border border-ink-soft/15 bg-white/60 p-3 text-sm text-ink placeholder:text-ink-soft/60 focus:border-card-lavender focus:outline-none"
        />
      </label>

      {localError && (
        <p className="mt-3 rounded-lg bg-sev-severe/15 px-3 py-2 text-sm text-ink">
          {localError}
        </p>
      )}

      <button
        type="button"
        disabled={!canSubmit}
        onClick={() => file && onSubmit(file, referenceText)}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-full bg-ink px-6 py-3.5 text-sm font-semibold text-white transition disabled:cursor-not-allowed disabled:opacity-40 enabled:hover:bg-ink/90"
      >
        {loading ? (
          <>
            <Spinner /> Verifying… (server may be waking up)
          </>
        ) : (
          "Verify my pronunciation"
        )}
      </button>
    </div>
  );
}

function Spinner() {
  return (
    <span className="h-4 w-4 animate-spin rounded-full border-2 border-white/40 border-t-white" />
  );
}
