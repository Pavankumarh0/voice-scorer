"""Pydantic response models. Shape mirrored on the frontend in lib/types.ts."""
from __future__ import annotations

from pydantic import BaseModel


class Phoneme(BaseModel):
    phoneme: str
    accuracy: float


class Word(BaseModel):
    word: str
    accuracy: float
    # One of: "None", "Mispronunciation", "Omission", "Insertion".
    error_type: str
    phonemes: list[Phoneme] = []


class CoachingTip(BaseModel):
    title: str
    detail: str


class Coaching(BaseModel):
    summary: str
    tips: list[CoachingTip] = []


class ScoreResponse(BaseModel):
    overall: float
    accuracy: float
    fluency: float
    completeness: float
    prosody: float
    # True when the user supplied reference text (scripted assessment).
    scripted: bool
    words: list[Word] = []
    # AI-generated coaching (OpenAI). None when OpenAI isn't configured/available.
    coaching: Coaching | None = None
