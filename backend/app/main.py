"""FastAPI entrypoint.

DPDP posture: no DB, no storage, no accounts. The uploaded audio exists only as
an in-request temp file and is deleted in a `finally`. Audio bytes are never
logged.
"""
from __future__ import annotations

import logging
import os

from fastapi import FastAPI, File, Form, HTTPException, UploadFile
from fastapi.middleware.cors import CORSMiddleware

from . import audio, coaching, scoring
from .config import get_settings
from .models import ScoreResponse

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("pronunciation-scorer")

settings = get_settings()

app = FastAPI(title="Pronunciation Scorer API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.allowed_origins,
    allow_credentials=False,
    allow_methods=["GET", "POST", "OPTIONS"],
    allow_headers=["*"],
)


@app.on_event("startup")
def _check_config() -> None:
    """Fail loudly at boot when Azure isn't configured — not deep in a request."""
    logger.info(
        "OpenAI coaching %s.",
        "enabled (model=%s)" % settings.openai_model
        if settings.openai_configured
        else "disabled (no key) — scoring works without it",
    )
    if settings.azure_configured:
        logger.info("Azure Speech configured (region=%s).", settings.azure_speech_region)
    else:
        logger.warning(
            "AZURE_SPEECH_KEY is missing or still the placeholder — /score will "
            "return 503 until a real key is set. See backend/.env."
        )


@app.get("/health")
def health() -> dict:
    return {"status": "ok", "azure_configured": settings.azure_configured}


@app.post("/score", response_model=ScoreResponse)
async def score(
    audio_file: UploadFile = File(..., alias="audio"),
    reference_text: str = Form(""),
) -> ScoreResponse:
    """Score a 30-45s English audio clip. Optional reference_text -> scripted."""
    raw_path: str | None = None
    wav_path: str | None = None
    try:
        # 1. Persist the upload to a temp file (streamed, not held wholesale in logs).
        import tempfile

        suffix = os.path.splitext(audio_file.filename or "")[1] or ".bin"
        fd, raw_path = tempfile.mkstemp(suffix=suffix)
        with os.fdopen(fd, "wb") as f:
            while chunk := await audio_file.read(1024 * 1024):
                f.write(chunk)

        # 2. Normalize to 16 kHz mono 16-bit PCM WAV first. Converting up front
        #    makes duration validation format-agnostic: browser MediaRecorder
        #    (hold-to-speak) webm blobs frequently omit duration from their
        #    header, so probing the WAV — which always carries an exact duration
        #    — is reliable where probing the raw upload is not.
        wav_path = audio.to_wav(raw_path)

        # 3. Server-side duration validation (defense in depth vs. the client check).
        duration = audio.probe_duration(wav_path)
        if not (settings.min_duration <= duration <= settings.max_duration):
            raise HTTPException(
                status_code=400,
                detail=(
                    f"Audio must be {int(settings.min_duration)}-{int(settings.max_duration)} "
                    f"seconds (got {duration:.1f}s)."
                ),
            )

        # 4. Score.
        result = scoring.assess(wav_path, reference_text)

        # 5. Optional AI coaching from the derived scores (never the audio).
        result["coaching"] = coaching.generate_coaching(result)

        return ScoreResponse(**result)

    finally:
        # 5. Zero-persistence: always delete temp files, success or failure.
        for p in (raw_path, wav_path):
            if p and os.path.exists(p):
                try:
                    os.remove(p)
                except OSError:
                    logger.warning("Failed to remove temp file (non-fatal).")
