"""Azure AI Speech — Pronunciation Assessment (continuous recognition).

Clips are 30-45s, which exceed Azure's ~15s single-shot limit, so we run
CONTINUOUS recognition and aggregate the per-utterance results. We read the raw
JSON result for per-word / per-phoneme detail (NBest[0].Words[].Phonemes[]),
which is richer than the flat SDK accessor.
"""
from __future__ import annotations

import json
import threading

import azure.cognitiveservices.speech as speechsdk
from fastapi import HTTPException

from .config import get_settings

# Words with these error types (or low accuracy) get flagged in the UI.
_ERROR_TYPES = {"None", "Mispronunciation", "Omission", "Insertion"}


def assess(wav_path: str, reference_text: str) -> dict:
    """Run pronunciation assessment on a 16 kHz mono WAV file.

    reference_text == "" -> unscripted (Azure scores against its own recognition).
    reference_text != "" -> scripted (more accurate).
    """
    settings = get_settings()
    if not settings.azure_configured:
        raise HTTPException(
            status_code=503,
            detail="Scoring is not configured on the server (missing Azure Speech credentials).",
        )

    reference_text = (reference_text or "").strip()
    scripted = bool(reference_text)

    speech_config = speechsdk.SpeechConfig(
        subscription=settings.azure_speech_key,
        region=settings.azure_speech_region,
    )
    audio_config = speechsdk.audio.AudioConfig(filename=wav_path)

    pa_config = speechsdk.PronunciationAssessmentConfig(
        reference_text=reference_text,
        grading_system=speechsdk.PronunciationAssessmentGradingSystem.HundredMark,
        granularity=speechsdk.PronunciationAssessmentGranularity.Phoneme,
        enable_miscue=scripted,  # miscue (omission/insertion) only meaningful when scripted
    )
    pa_config.enable_prosody_assessment()

    recognizer = speechsdk.SpeechRecognizer(
        speech_config=speech_config,
        language="en-US",
        audio_config=audio_config,
    )
    pa_config.apply_to(recognizer)

    utterances: list[dict] = []
    cancel_error: dict = {}
    done = threading.Event()

    def on_recognized(evt: speechsdk.SpeechRecognitionEventArgs) -> None:
        if evt.result.reason != speechsdk.ResultReason.RecognizedSpeech:
            return
        raw = evt.result.properties.get(
            speechsdk.PropertyId.SpeechServiceResponse_JsonResult
        )
        if not raw:
            return
        try:
            payload = json.loads(raw)
        except (json.JSONDecodeError, TypeError):
            return
        nbest = payload.get("NBest") or []
        if not nbest:
            return
        utterances.append(nbest[0])

    def on_canceled(evt: speechsdk.SpeechRecognitionCanceledEventArgs) -> None:
        if evt.reason == speechsdk.CancellationReason.Error:
            cancel_error["detail"] = evt.error_details or "Unknown Azure error."
        done.set()

    def on_stopped(_evt) -> None:
        done.set()

    recognizer.recognized.connect(on_recognized)
    recognizer.canceled.connect(on_canceled)
    recognizer.session_stopped.connect(on_stopped)

    recognizer.start_continuous_recognition()
    # Generous ceiling: 45s of audio should finish well within this.
    done.wait(timeout=180)
    recognizer.stop_continuous_recognition()

    if cancel_error:
        raise HTTPException(
            status_code=502,
            detail=f"Speech service error: {cancel_error['detail']}",
        )

    if not utterances:
        raise HTTPException(
            status_code=422,
            detail="No speech could be recognized in the audio.",
        )

    return _aggregate(utterances, scripted)


def _aggregate(utterances: list[dict], scripted: bool) -> dict:
    """Combine per-utterance NBest results into one flat score payload.

    Utterance-level scores are averaged weighted by word count; words are
    concatenated in order.
    """
    total_words = 0
    acc_sum = flu_sum = comp_sum = pros_sum = pron_sum = 0.0
    words: list[dict] = []

    for utt in utterances:
        pa = utt.get("PronunciationAssessment") or {}
        utt_words = utt.get("Words") or []
        weight = max(len(utt_words), 1)
        total_words += weight

        acc_sum += float(pa.get("AccuracyScore", 0.0)) * weight
        flu_sum += float(pa.get("FluencyScore", 0.0)) * weight
        comp_sum += float(pa.get("CompletenessScore", 0.0)) * weight
        pros_sum += float(pa.get("ProsodyScore", 0.0)) * weight
        pron_sum += float(pa.get("PronScore", 0.0)) * weight

        for w in utt_words:
            wpa = w.get("PronunciationAssessment") or {}
            error_type = wpa.get("ErrorType", "None")
            if error_type not in _ERROR_TYPES:
                error_type = "None"
            phonemes = [
                {
                    "phoneme": ph.get("Phoneme", ""),
                    "accuracy": float(
                        (ph.get("PronunciationAssessment") or {}).get("AccuracyScore", 0.0)
                    ),
                }
                for ph in (w.get("Phonemes") or [])
            ]
            words.append(
                {
                    "word": w.get("Word", ""),
                    "accuracy": float(wpa.get("AccuracyScore", 0.0)),
                    "error_type": error_type,
                    "phonemes": phonemes,
                }
            )

    denom = total_words or 1
    return {
        "overall": round(pron_sum / denom, 1),
        "accuracy": round(acc_sum / denom, 1),
        "fluency": round(flu_sum / denom, 1),
        "completeness": round(comp_sum / denom, 1),
        "prosody": round(pros_sum / denom, 1),
        "scripted": scripted,
        "words": words,
    }
