"""Optional OpenAI coaching layer.

Turns Azure's numeric assessment into short, friendly, actionable feedback.

Privacy: this sends the *derived* results (scores + the words/sounds that were
flagged) to OpenAI — never the audio. It is best-effort: any failure (missing
key, network, bad response) returns None so scoring still succeeds.
"""
from __future__ import annotations

import json
import logging

from .config import get_settings

logger = logging.getLogger("pronunciation-scorer")

_SYSTEM_PROMPT = (
    "You are a warm, expert English pronunciation coach. You are given a "
    "learner's automated pronunciation assessment (overall and sub-scores plus "
    "the specific words and phonemes they struggled with). Write brief, "
    "encouraging, concrete feedback they can act on. Reference the actual weak "
    "words and sounds. Do not invent scores. Respond ONLY with JSON matching: "
    '{"summary": string (1-2 sentences), "tips": [{"title": string (short), '
    '"detail": string (1-2 sentences, actionable)}]} with 2 to 4 tips.'
)


def _build_user_payload(result: dict) -> dict:
    """Compact, non-audio summary of the assessment for the model."""
    flagged = [
        {
            "word": w.get("word"),
            "accuracy": round(w.get("accuracy", 0.0)),
            "error_type": w.get("error_type"),
            "weak_phonemes": [
                {"phoneme": p.get("phoneme"), "accuracy": round(p.get("accuracy", 0.0))}
                for p in sorted(
                    w.get("phonemes", []), key=lambda p: p.get("accuracy", 0.0)
                )[:3]
            ],
        }
        for w in result.get("words", [])
        if w.get("error_type", "None") != "None" or w.get("accuracy", 100.0) < 60
    ][:20]

    return {
        "overall": result.get("overall"),
        "accuracy": result.get("accuracy"),
        "fluency": result.get("fluency"),
        "completeness": result.get("completeness"),
        "prosody": result.get("prosody"),
        "scripted": result.get("scripted"),
        "flagged_words": flagged,
    }


def generate_coaching(result: dict) -> dict | None:
    """Return {"summary": str, "tips": [{"title","detail"}]} or None."""
    settings = get_settings()
    if not settings.openai_configured:
        return None

    try:
        from openai import OpenAI

        client = OpenAI(api_key=settings.openai_api_key, timeout=25.0)
        completion = client.chat.completions.create(
            model=settings.openai_model,
            response_format={"type": "json_object"},
            temperature=0.5,
            max_tokens=500,
            messages=[
                {"role": "system", "content": _SYSTEM_PROMPT},
                {
                    "role": "user",
                    "content": json.dumps(_build_user_payload(result)),
                },
            ],
        )
        raw = completion.choices[0].message.content or ""
        data = json.loads(raw)
    except Exception as exc:  # best-effort: never break scoring
        logger.warning("Coaching generation skipped: %s", type(exc).__name__)
        return None

    summary = str(data.get("summary", "")).strip()
    tips_in = data.get("tips", []) or []
    tips = [
        {
            "title": str(t.get("title", "")).strip(),
            "detail": str(t.get("detail", "")).strip(),
        }
        for t in tips_in
        if isinstance(t, dict) and (t.get("title") or t.get("detail"))
    ][:4]

    if not summary and not tips:
        return None
    return {"summary": summary, "tips": tips}
