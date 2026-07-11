"""Runtime configuration read from environment variables.

Secrets (the Azure Speech key) live ONLY here, sourced from the server-side
environment. Nothing is written to disk or logged.
"""
from __future__ import annotations

import os
from functools import lru_cache

# Values shipped in .env.example — treat them as "not configured" so a forgotten
# copy-paste surfaces as a clear config error, not a cryptic Azure failure.
_PLACEHOLDERS = {"", "your-azure-speech-key", "your-openai-api-key", "changeme"}


class Settings:
    def __init__(self) -> None:
        self.azure_speech_key: str = os.getenv("AZURE_SPEECH_KEY", "").strip()
        self.azure_speech_region: str = os.getenv("AZURE_SPEECH_REGION", "centralindia").strip()

        # OpenAI — optional coaching layer on top of Azure's scores.
        self.openai_api_key: str = os.getenv("OPENAI_API_KEY", "").strip()
        self.openai_model: str = os.getenv("OPENAI_MODEL", "gpt-4o-mini").strip()

        origins = os.getenv(
            "ALLOWED_ORIGINS",
            "http://localhost:3000",
        )
        # Comma-separated list -> clean list of origins.
        self.allowed_origins: list[str] = [
            o.strip() for o in origins.split(",") if o.strip()
        ]

        # Duration bounds (seconds), inclusive.
        self.min_duration: float = 30.0
        self.max_duration: float = 45.0

    @property
    def azure_configured(self) -> bool:
        return (
            self.azure_speech_key.lower() not in _PLACEHOLDERS
            and bool(self.azure_speech_region)
        )

    @property
    def openai_configured(self) -> bool:
        return self.openai_api_key.lower() not in _PLACEHOLDERS


@lru_cache
def get_settings() -> Settings:
    return Settings()
