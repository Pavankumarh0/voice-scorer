// Mirrors backend/app/models.py

export type ErrorType = "None" | "Mispronunciation" | "Omission" | "Insertion";

export interface Phoneme {
  phoneme: string;
  accuracy: number;
}

export interface Word {
  word: string;
  accuracy: number;
  error_type: ErrorType;
  phonemes: Phoneme[];
}

export interface CoachingTip {
  title: string;
  detail: string;
}

export interface Coaching {
  summary: string;
  tips: CoachingTip[];
}

export interface ScoreResponse {
  overall: number;
  accuracy: number;
  fluency: number;
  completeness: number;
  prosody: number;
  scripted: boolean;
  words: Word[];
  coaching: Coaching | null;
}
