import { Injectable, inject, signal } from '@angular/core';

import { LOCAL_STORE } from '../core/storage/key-value-store';

export type GameMode = 'quiz' | 'infinite';
export type Difficulty = 'easy' | 'medium' | 'hard';
export type TrackSource = 'top' | 'saved' | 'genre';

export interface GameSettings {
  mode: GameMode;
  difficulty: Difficulty;
  source: TrackSource;
  genre: string;
  quizLength: number;
}

/** Seconds of music the player hears for each difficulty. */
export const CLIP_SECONDS: Readonly<Record<Difficulty, number>> = {
  easy: 30,
  medium: 20,
  hard: 10,
};

export const GENRES: readonly { value: string; label: string }[] = [
  { value: 'pop', label: 'Pop' },
  { value: 'rock', label: 'Rock' },
  { value: 'hip-hop', label: 'Hip-hop' },
  { value: 'r&b', label: 'R&B' },
  { value: 'country', label: 'Country' },
  { value: 'jazz', label: 'Jazz' },
  { value: 'alternative', label: 'Alternative' },
  { value: 'latin', label: 'Latin' },
  { value: 'k-pop', label: 'K-pop' },
  { value: 'edm', label: 'Electronic' },
];

export const QUIZ_LENGTHS: readonly number[] = [5, 10, 15];

export const DEFAULT_SETTINGS: Readonly<GameSettings> = {
  mode: 'quiz',
  difficulty: 'easy',
  source: 'top',
  genre: 'pop',
  quizLength: 5,
};

const STORAGE_KEY = 'whos-who.settings';

const oneOf = <T extends string>(value: unknown, allowed: readonly T[], fallback: T): T =>
  allowed.includes(value as T) ? (value as T) : fallback;

/** Accepts any value and returns valid settings. Unknown or broken fields use the defaults. */
export function sanitizeSettings(raw: unknown): GameSettings {
  const source = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  return {
    mode: oneOf(source['mode'], ['quiz', 'infinite'], DEFAULT_SETTINGS.mode),
    difficulty: oneOf(
      source['difficulty'],
      ['easy', 'medium', 'hard'],
      DEFAULT_SETTINGS.difficulty,
    ),
    source: oneOf(source['source'], ['top', 'saved', 'genre'], DEFAULT_SETTINGS.source),
    genre: oneOf(
      source['genre'],
      GENRES.map((genre) => genre.value),
      DEFAULT_SETTINGS.genre,
    ),
    quizLength: QUIZ_LENGTHS.includes(source['quizLength'] as number)
      ? (source['quizLength'] as number)
      : DEFAULT_SETTINGS.quizLength,
  };
}

/** Game settings that persist between visits on this device. */
@Injectable({ providedIn: 'root' })
export class GameSettingsService {
  private readonly store = inject(LOCAL_STORE);
  private readonly state = signal<GameSettings>(this.load());

  readonly settings = this.state.asReadonly();

  update(changes: Partial<GameSettings>): void {
    const next = sanitizeSettings({ ...this.state(), ...changes });
    this.state.set(next);
    this.store.setItem(STORAGE_KEY, JSON.stringify(next));
  }

  reset(): void {
    this.update(DEFAULT_SETTINGS);
  }

  private load(): GameSettings {
    try {
      return sanitizeSettings(JSON.parse(this.store.getItem(STORAGE_KEY) ?? 'null'));
    } catch {
      return { ...DEFAULT_SETTINGS };
    }
  }
}
