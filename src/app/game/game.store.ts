import { DestroyRef, Injectable, InjectionToken, computed, inject, signal } from '@angular/core';

import { SpotifyApiService } from '../core/spotify/spotify-api.service';
import { describeSpotifyError } from '../core/spotify/spotify-errors';
import { GameTrack } from '../core/spotify/spotify-models';
import { DEMO_TRACKS } from './demo/demo-tracks';
import { CLIP_SECONDS, GameSettings, GameSettingsService } from './game-settings.service';
import { CLIP_PLAYER } from './playback/clip-player';
import {
  CHOICES_PER_QUESTION,
  Question,
  RandomSource,
  buildQuestion,
  uniqueTracks,
} from './question-builder';

export const RANDOM_SOURCE = new InjectionToken<RandomSource>('RANDOM_SOURCE', {
  providedIn: 'root',
  factory: () => Math.random,
});

export type GamePhase = 'idle' | 'loading' | 'error' | 'question' | 'answered' | 'finished';
export type FinishReason = 'quiz-complete' | 'wrong-answer' | 'out-of-songs';

const NOT_ENOUGH_TRACKS: Record<GameSettings['source'], string> = {
  top: 'Spotify does not have enough listening history for your account yet. Pick Liked Songs or a genre in Settings.',
  saved:
    'You need at least 4 Liked Songs to play with them. Pick your top tracks or a genre in Settings.',
  genre: 'Spotify returned too few songs for this genre. Pick another genre in Settings.',
};

/**
 * All game rules in one place. One instance per game page.
 * The page only reads signals and calls start, answer and continue.
 */
@Injectable()
export class GameStore {
  private readonly api = inject(SpotifyApiService);
  private readonly settingsService = inject(GameSettingsService);
  private readonly player = inject(CLIP_PLAYER);
  private readonly random = inject(RANDOM_SOURCE);
  /** Set in demo mode. The game then uses these songs and never calls Spotify. */
  private readonly demoTracks = inject(DEMO_TRACKS, { optional: true });

  private pool: GameTrack[] = [];
  private readonly usedIds = new Set<string>();
  private timer: ReturnType<typeof setInterval> | null = null;

  readonly phase = signal<GamePhase>('idle');
  readonly error = signal<string | null>(null);
  readonly question = signal<Question | null>(null);
  readonly selectedId = signal<string | null>(null);
  readonly lastAnswerCorrect = signal(false);
  readonly score = signal(0);
  readonly round = signal(0);
  readonly timeLeft = signal(0);
  readonly finishReason = signal<FinishReason | null>(null);
  /** Settings are locked in when a game starts. */
  readonly settings = signal<GameSettings>(this.settingsService.settings());

  readonly clipSeconds = computed(() => CLIP_SECONDS[this.settings().difficulty]);
  readonly totalRounds = computed(() =>
    this.settings().mode === 'quiz' ? this.settings().quizLength : null,
  );
  readonly timedOut = computed(() => this.phase() === 'answered' && this.selectedId() === null);

  constructor() {
    inject(DestroyRef).onDestroy(() => {
      this.clearTimer();
      this.player.stop();
    });
  }

  async start(): Promise<void> {
    this.clearTimer();
    this.player.stop();
    this.settings.set(this.settingsService.settings());
    this.score.set(0);
    this.round.set(0);
    this.usedIds.clear();
    this.question.set(null);
    this.selectedId.set(null);
    this.finishReason.set(null);
    this.error.set(null);
    this.phase.set('loading');

    try {
      this.pool = uniqueTracks(await this.loadTracks(this.settings()));
    } catch (error) {
      this.error.set(describeSpotifyError(error));
      this.phase.set('error');
      return;
    }
    if (this.pool.length < CHOICES_PER_QUESTION) {
      this.error.set(NOT_ENOUGH_TRACKS[this.settings().source]);
      this.phase.set('error');
      return;
    }
    this.nextQuestion();
  }

  /** The player picked a choice. Null means the timer ran out. */
  answer(trackId: string | null): void {
    const question = this.question();
    if (this.phase() !== 'question' || !question) return;
    this.clearTimer();
    this.player.stop();
    const correct = trackId !== null && trackId === question.answer.id;
    this.selectedId.set(trackId);
    this.lastAnswerCorrect.set(correct);
    if (correct) this.score.update((score) => score + 1);
    this.phase.set('answered');
  }

  /** Moves on after the answer screen. */
  continue(): void {
    if (this.phase() !== 'answered') return;
    if (this.settings().mode === 'infinite' && !this.lastAnswerCorrect()) {
      this.finish('wrong-answer');
    } else {
      this.nextQuestion();
    }
  }

  private nextQuestion(): void {
    const settings = this.settings();
    if (settings.mode === 'quiz' && this.round() >= settings.quizLength) {
      this.finish('quiz-complete');
      return;
    }
    const question = buildQuestion(this.pool, this.usedIds, this.random);
    if (!question) {
      this.finish('out-of-songs');
      return;
    }
    this.usedIds.add(question.answer.id);
    this.question.set(question);
    this.selectedId.set(null);
    this.round.update((round) => round + 1);
    this.timeLeft.set(this.clipSeconds());
    this.phase.set('question');
    void this.player.play(question.answer, this.clipSeconds());
    this.startTimer();
  }

  private finish(reason: FinishReason): void {
    this.clearTimer();
    this.player.stop();
    this.finishReason.set(reason);
    this.phase.set('finished');
  }

  private startTimer(): void {
    this.clearTimer();
    this.timer = setInterval(() => {
      this.timeLeft.update((seconds) => Math.max(0, seconds - 1));
      if (this.timeLeft() === 0) {
        this.answer(null);
      }
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private loadTracks(settings: GameSettings): Promise<GameTrack[]> {
    if (this.demoTracks) {
      return Promise.resolve([...this.demoTracks]);
    }
    switch (settings.source) {
      case 'top':
        return this.api.getTopTracks();
      case 'saved':
        return this.api.getSavedTracks();
      case 'genre':
        return this.api.searchGenre(settings.genre);
    }
  }
}
