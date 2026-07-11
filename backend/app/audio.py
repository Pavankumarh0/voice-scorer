"""Audio validation + normalization via ffprobe / ffmpeg.

The `ffmpeg` system package provides both `ffmpeg` and `ffprobe` (installed in
the Dockerfile). We never inspect or log the audio content itself.
"""
from __future__ import annotations

import subprocess
import tempfile

from fastapi import HTTPException


def probe_duration(path: str) -> float:
    """Return the audio duration in seconds using ffprobe.

    Raises HTTPException(400) if the file is not decodable audio.
    """
    try:
        proc = subprocess.run(
            [
                "ffprobe",
                "-v", "error",
                "-show_entries", "format=duration",
                "-of", "default=noprint_wrappers=1:nokey=1",
                path,
            ],
            capture_output=True,
            text=True,
            timeout=30,
        )
    except (OSError, subprocess.TimeoutExpired):
        raise HTTPException(status_code=400, detail="Could not read the audio file.")

    raw = proc.stdout.strip()
    try:
        duration = float(raw)
    except (TypeError, ValueError):
        raise HTTPException(
            status_code=400,
            detail="Unsupported or corrupt audio file — could not determine duration.",
        )

    if duration <= 0:
        raise HTTPException(status_code=400, detail="Audio file has no playable content.")

    return duration


def to_wav(src_path: str) -> str:
    """Transcode any input to 16 kHz mono 16-bit PCM WAV (Azure's expected format).

    Returns the path to a new temp WAV file (caller owns cleanup).
    Raises HTTPException(400) if ffmpeg cannot decode the input.
    """
    fd, out_path = tempfile.mkstemp(suffix=".wav")
    # Close the fd immediately; ffmpeg writes to the path itself.
    import os
    os.close(fd)

    try:
        proc = subprocess.run(
            [
                "ffmpeg",
                "-y",
                "-i", src_path,
                "-ar", "16000",
                "-ac", "1",
                "-sample_fmt", "s16",
                "-f", "wav",
                out_path,
            ],
            capture_output=True,
            text=True,
            timeout=120,
        )
    except (OSError, subprocess.TimeoutExpired):
        raise HTTPException(status_code=400, detail="Could not decode audio.")

    if proc.returncode != 0:
        raise HTTPException(status_code=400, detail="Could not decode audio.")

    return out_path
