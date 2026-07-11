export const MIN_DURATION = 30;
export const MAX_DURATION = 45;

/**
 * Read an audio file's duration in the browser BEFORE uploading, so we never
 * send audio that's out of bounds. Tries a lightweight <audio> element first
 * (cheap, works for most formats), falling back to decodeAudioData.
 */
export async function getAudioDuration(file: File): Promise<number> {
  const viaElement = await durationViaElement(file).catch(() => NaN);
  if (Number.isFinite(viaElement) && viaElement > 0) return viaElement;

  return durationViaDecode(file);
}

function durationViaElement(file: File): Promise<number> {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const el = document.createElement("audio");
    el.preload = "metadata";
    el.onloadedmetadata = () => {
      URL.revokeObjectURL(url);
      resolve(el.duration);
    };
    el.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("metadata load failed"));
    };
    el.src = url;
  });
}

async function durationViaDecode(file: File): Promise<number> {
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext })
      .webkitAudioContext;
  const ctx = new AudioCtx();
  try {
    const buf = await file.arrayBuffer();
    const decoded = await ctx.decodeAudioData(buf);
    return decoded.duration;
  } finally {
    ctx.close();
  }
}

export function durationError(seconds: number): string | null {
  if (!Number.isFinite(seconds) || seconds <= 0) {
    return "Could not read this audio file. Please try a different one.";
  }
  if (seconds < MIN_DURATION || seconds > MAX_DURATION) {
    return `Clip must be ${MIN_DURATION}-${MAX_DURATION} seconds (this one is ${seconds.toFixed(
      1
    )}s).`;
  }
  return null;
}
