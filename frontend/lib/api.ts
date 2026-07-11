import type { ScoreResponse } from "./types";

// Strip any trailing slash(es) so `${API_URL}/score` never becomes `…//score`
// (a double slash 308-redirects and then trips CORS / 404s).
const API_URL = (process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000").replace(
  /\/+$/,
  ""
);

export async function scoreAudio(
  file: File,
  referenceText: string
): Promise<ScoreResponse> {
  const form = new FormData();
  form.append("audio", file);
  form.append("reference_text", referenceText.trim());

  let res: Response;
  try {
    res = await fetch(`${API_URL}/score`, { method: "POST", body: form });
  } catch {
    throw new Error(
      "Couldn't reach the scoring server. It may be waking up from idle — wait a moment and try again."
    );
  }

  if (!res.ok) {
    let detail = `Scoring failed (${res.status}).`;
    try {
      const body = await res.json();
      if (body?.detail) detail = String(body.detail);
    } catch {
      /* keep default */
    }
    throw new Error(detail);
  }

  return (await res.json()) as ScoreResponse;
}
