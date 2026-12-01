import { Injectable, signal } from '@angular/core';

import { GameMode } from './game-settings.service';

/** Where a finished game was played, so "Play Again!" goes back to the same kind of game. */
export type PlayRoute = '/play' | '/demo';

/** Carries the result of the last game from the game page to the leaderboard page. */
@Injectable({ providedIn: 'root' })
export class AnswerTrackerService {
  private readonly correct = signal(0);

  readonly correctAnswerCount = this.correct.asReadonly();
  readonly mode = signal<GameMode>('infinite');
  readonly playRoute = signal<PlayRoute | null>(null);
  /** True once this game's score is on the leaderboard, so it cannot be saved twice. */
  readonly saved = signal(false);

  record(correctAnswers: number, mode: GameMode, playRoute: PlayRoute): void {
    this.correct.set(correctAnswers);
    this.mode.set(mode);
    this.playRoute.set(playRoute);
    this.saved.set(false);
  }

  resetCorrectAnswers(): void {
    this.correct.set(0);
    this.saved.set(false);
  }
}
