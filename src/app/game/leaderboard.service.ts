import { Injectable, inject, signal } from '@angular/core';

import { LOCAL_STORE } from '../core/storage/key-value-store';
import { GameMode } from './game-settings.service';

export interface ScoreEntry {
  name: string;
  score: number;
  mode: GameMode;
  /** ISO date string. */
  date: string;
}

export const MAX_ENTRIES = 10;
export const MAX_NAME_LENGTH = 20;
const STORAGE_KEY = 'whos-who.leaderboard';

function isScoreEntry(value: unknown): value is ScoreEntry {
  if (typeof value !== 'object' || value === null) return false;
  const entry = value as Record<string, unknown>;
  return (
    typeof entry['name'] === 'string' &&
    entry['name'].trim().length > 0 &&
    typeof entry['score'] === 'number' &&
    Number.isInteger(entry['score']) &&
    entry['score'] >= 0 &&
    (entry['mode'] === 'quiz' || entry['mode'] === 'infinite') &&
    typeof entry['date'] === 'string'
  );
}

/** Highest score first. Ties go to whoever got there first. */
export function rankEntries(entries: readonly ScoreEntry[]): ScoreEntry[] {
  return [...entries]
    .sort((a, b) => b.score - a.score || a.date.localeCompare(b.date))
    .slice(0, MAX_ENTRIES);
}

/** Top scores saved on this device. */
@Injectable({ providedIn: 'root' })
export class LeaderboardService {
  private readonly store = inject(LOCAL_STORE);
  private readonly state = signal<ScoreEntry[]>(this.load());

  readonly entries = this.state.asReadonly();

  /** Saves a score. Returns its 1-based rank, or null if it did not make the board. */
  add(name: string, score: number, mode: GameMode, now: Date = new Date()): number | null {
    const cleanName = name.replace(/\s+/g, ' ').trim().slice(0, MAX_NAME_LENGTH);
    if (!cleanName || !Number.isInteger(score) || score < 0) {
      return null;
    }
    const entry: ScoreEntry = { name: cleanName, score, mode, date: now.toISOString() };
    const ranked = rankEntries([...this.state(), entry]);
    this.save(ranked);
    const index = ranked.indexOf(entry);
    return index === -1 ? null : index + 1;
  }

  /** True when this score would earn a place on the board. */
  qualifies(score: number): boolean {
    const entries = this.state();
    return score > 0 && (entries.length < MAX_ENTRIES || score > (entries.at(-1)?.score ?? 0));
  }

  clear(): void {
    this.save([]);
  }

  private save(entries: ScoreEntry[]): void {
    this.state.set(entries);
    this.store.setItem(STORAGE_KEY, JSON.stringify(entries));
  }

  private load(): ScoreEntry[] {
    try {
      const parsed: unknown = JSON.parse(this.store.getItem(STORAGE_KEY) ?? '[]');
      return Array.isArray(parsed) ? rankEntries(parsed.filter(isScoreEntry)) : [];
    } catch {
      return [];
    }
  }
}
