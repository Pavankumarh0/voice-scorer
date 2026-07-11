# Pronunciation Scorer

**🔴 Live demo: [voice-scorer.vercel.app](https://voice-scorer.vercel.app/)**

Upload a 30–45 second English audio clip and get back an **overall pronunciation
score** plus **word- and phoneme-level feedback** that highlights
mispronunciations, omissions, and unclear sounds — feedback a learner can act on.

- **Frontend** — Next.js (TypeScript) → Vercel
- **Backend** — FastAPI (Docker) → Render
- **Scoring** — Azure AI Speech, Pronunciation Assessment (region: Central India)
- **Coaching** — OpenAI turns the scores into short, actionable tips (optional; off when no key)

No database. No object storage. No accounts. The audio exists only as an
in-request temp file and is deleted the moment scoring returns.

```
Browser (Next.js / Vercel)
  └─ HTTPS multipart: audio + optional reference text
     └─ FastAPI (Docker / Render, India)
        ├─ ffprobe duration check (30–45s) → 400 if outside
        ├─ ffmpeg → 16 kHz mono 16-bit PCM WAV
        ├─ Azure continuous recognition + Pronunciation Assessment
        └─ delete temp file in `finally` (nothing persisted)
```

---

## Repository layout

```
backend/    FastAPI service + Dockerfile (ffmpeg baked in)
frontend/   Next.js app (App Router, Tailwind)
```

---

## Local development

### 1. Backend

Requires Docker (ffmpeg/ffprobe come from the image), **or** local Python 3.11 +
ffmpeg installed on PATH.

```bash
cd backend
cp .env.example .env        # fill in your Azure key
```

**With Docker (recommended — matches production):**

```bash
docker build -t pron-scorer-api .
docker run --rm -p 8000:8000 --env-file .env pron-scorer-api
```

**With local Python:**

```bash
python -m venv .venv && source .venv/bin/activate   # Windows: .venv\Scripts\activate
pip install -r requirements.txt
uvicorn app.main:app --reload --port 8000
```

Check it: `curl http://localhost:8000/health` →
`{"status":"ok","azure_configured":true}`.

### 2. Frontend

```bash
cd frontend
cp .env.local.example .env.local     # NEXT_PUBLIC_API_URL=http://localhost:8000
npm install
npm run dev                          # http://localhost:3000
```

---

## Environment variables

**backend/.env**

| Var | Example | Notes |
| --- | --- | --- |
| `AZURE_SPEECH_KEY` | `abc123…` | From your Azure Speech resource. Server-side only. |
| `AZURE_SPEECH_REGION` | `centralindia` | Must match the resource's region. |
| `ALLOWED_ORIGINS` | `http://localhost:3000,https://your-app.vercel.app` | Comma-separated, no trailing slash. |

**frontend/.env.local**

| Var | Example | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_API_URL` | `https://your-api.onrender.com` | Backend base URL, no trailing slash. |

---

## Provisioning Azure Speech

1. Azure Portal → **Create a resource** → **Speech**.
2. Region: **Central India** (keeps processing in-country).
3. After creation → **Keys and Endpoint** → copy **Key 1** and the region.
4. Put them in `backend/.env` locally, and in Render's env vars for production.

---

## Deploy

### Backend → Render

**Easiest — Blueprint:** in Render, **New + → Blueprint → select this repo**.
It reads [`render.yaml`](render.yaml) (Docker service from `backend/`, health
check `/health`, Singapore region). During apply you'll be prompted for the two
`sync: false` secrets: **`AZURE_SPEECH_KEY`** (Key 1) and **`ALLOWED_ORIGINS`**
(your Vercel URL). Confirm **`AZURE_SPEECH_REGION`** matches your Azure resource
(the blueprint defaults it to `eastus`).

**Manual alternative:** New **Web Service** from this repo, **Root Directory** =
`backend`, runtime **Docker**; set `AZURE_SPEECH_KEY`, `AZURE_SPEECH_REGION`,
`ALLOWED_ORIGINS`; health check path `/health`.

> Render has no India region — Singapore is the closest. If in-country residency
> matters, that constraint lives with the compute host, not this config.

> Note: on Render's free tier the service sleeps when idle, so the **first**
> request after a while has a cold-start delay. The UI shows a "server may be
> waking up" message during scoring.

### Frontend → Vercel

This is a monorepo, so Vercel only builds the `frontend/` service (the backend
lives on Render). The one required setting is the **Root Directory**; build
config and headers come from [`frontend/vercel.json`](frontend/vercel.json)
(which also sends `Permissions-Policy: microphone=(self)` so hold-to-speak
works).

1. Import the repo → **Root Directory** = `frontend` (Project Settings →
   General → Root Directory). Vercel then reads `frontend/vercel.json`.
2. Env var: `NEXT_PUBLIC_API_URL` = your Render service URL.
3. After the first deploy, add the Vercel URL to the backend's `ALLOWED_ORIGINS`
   on Render and redeploy the backend.
4. (Optional, for the India residency story) set the project's Function Region
   to **Mumbai (bom1)** — the app is largely static, so this is cosmetic.

#### Frontend ↔ backend: direct (CORS) vs. same-origin proxy

Two supported ways for the browser to reach the backend:

- **Direct + CORS (default, recommended for file uploads):** the browser calls
  the Render URL directly. Set `NEXT_PUBLIC_API_URL` = Render URL and list the
  Vercel origin in the backend's `ALLOWED_ORIGINS`. No extra hop, no upload-size
  middleman.
- **Same-origin proxy (no CORS):** the browser calls `/api/backend/*` and Vercel
  proxies to Render via the rewrite in [`next.config.mjs`](frontend/next.config.mjs).
  Set `NEXT_PUBLIC_API_URL=/api/backend` **and** `BACKEND_ORIGIN` = Render URL.
  Cleaner origin, but audio POSTs flow through Vercel (mind its request-size
  limits).

> Note: Vercel deploys a **single** service (the frontend). It has no multi-service
> config — the backend is a Docker service on Render, reached by whichever option
> above you pick.

---

## API

### `POST /score`

Multipart form:

- `audio` — the audio file (any format ffmpeg can decode).
- `reference_text` — optional. Provided → **scripted** (more accurate). Empty →
  **unscripted** (scored against Azure's own recognition).

Response `200`:

```json
{
  "overall": 87.4,
  "accuracy": 89.1,
  "fluency": 85.0,
  "completeness": 100.0,
  "prosody": 82.3,
  "scripted": false,
  "words": [
    {
      "word": "pronunciation",
      "accuracy": 62.0,
      "error_type": "Mispronunciation",
      "phonemes": [{ "phoneme": "n", "accuracy": 41.0 }]
    }
  ]
}
```

Errors: `400` (duration outside 30–45s / undecodable audio), `422` (no speech
recognized), `502` (Azure error), `503` (server missing Azure credentials).

---

## Privacy — DPDP Act 2023 posture

Design principle: **treat the audio as personal data and keep the data footprint
at zero.**

- **Consent** — an explicit, standalone checkbox gates the upload, with a
  plain-language notice: what's collected (the audio + optional text), the single
  purpose (pronunciation scoring), that nothing is stored, and a grievance
  contact.
- **Storage & retention** — none. No DB, no accounts, no object storage. The
  audio lives only as an in-request temp file, deleted in a `finally`; it is never
  written to logs. Purpose limitation and erasure hold by construction.
- **Processors** — the **audio** goes only to Azure AI Speech. The **derived
  results** (scores + flagged words, never the audio) are sent to **OpenAI** to
  generate coaching tips; this is disclosed in the consent notice and is disabled
  automatically when `OPENAI_API_KEY` is unset.
- **Data residency** — frontend on Vercel, backend pinned to an Indian region,
  Azure Speech provisioned in Central India → audio processed in-country.
- **Security** — HTTPS end to end, the Azure key only in server-side env vars, no
  audio in application logs.

> Set a real grievance contact in `frontend/components/ConsentGate.tsx`
> (`GRIEVANCE_EMAIL`) before going live.

---

## Non-goals (v1)

No mic capture, waveform playback, history, or accounts — all deliberately out of
scope to preserve the zero-persistence default. See the architecture note for the
"next week" roadmap (progress tracking behind consented, region-locked storage; a
DIY Whisper + wav2vec2 phoneme pipeline; in-browser recording).
