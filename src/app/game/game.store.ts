import { DestroyRef, Injectable, InjectionToken, computed, inject, signal } from '@angular/core';

import { SpotifyApiService } from '../core/spotify/spotify-api.service';
import { describeSpotifyError } from '../core/spotify/spotify-errors';
import { GameTrack } from '../core/spotify/spotify-models';
import { DEMO_TRACKS } from './demo/demo-tracks';
import { DEMO_PREVIEW_LOADER } from './demo/demo-preview-loader';
import {
  CLIP_SECONDS,
  GameSettings,
  GameSettingsService,
  QUIZ_LENGTH,
} from './game-settings.service';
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

/** How long the answer and the album art stay on screen before the next song. */
export const REVEAL_MS = 5000;

export type GamePhase = 'idle' | 'loading' | 'error' | 'question' | 'answered' | 'finished';
export type FinishReason = 'quiz-complete' | 'wrong-answer' | 'out-of-songs';

const NOT_ENOUGH_TRACKS: Record<GameSettings['source'], string> = {
  top: 'Spotify does not have enough listening history for your account yet. Pick Liked Songs or a genre in Game Configuration.',
  saved:
    'You need at least 4 Liked Songs to play with them. Pick your top tracks or a genre in Game Configuration.',
  genre: 'Spotify returned too few songs for this genre. Pick another genre in Game Configuration.',
};

/**
 * The game rules in one place. One instance per game page.
 *
 * Rules from the original game:
 * - Each song plays for 30, 20 or 10 seconds (easy, medium, hard). The countdown shows the time
 *   left. When it reaches 0 the music stops, and the player can still answer.
 * - After an answer, "Correct!" or "Incorrect!" and the album art show for 5 seconds.
 *   Then the next song starts on its own.
 * - Infinite mode goes on until the first wrong answer. Quiz mode is a set of 10 songs.
 */
@Injectable()
export class GameStore {
  private readonly api = inject(SpotifyApiService);
  private readonly settingsService = inject(GameSettingsService);
  private readonly player = inject(CLIP_PLAYER);
  private readonly random = inject(RANDOM_SOURCE);
  /** Set in demo mode. The game then uses these songs and never calls Spotify. */
  private readonly demoTracks = inject(DEMO_TRACKS, { optional: true });
  /** Set on the demo route. Loads real songs with previews; the made-up songs are the backup. */
  private readonly demoPreviews = inject(DEMO_PREVIEW_LOADER, { optional: true });

  private pool: GameTrack[] = [];
  private readonly usedIds = new Set<string>();
  private timer: ReturnType<typeof setInterval> | null = null;
  private revealTimeout: ReturnType<typeof setTimeout> | null = null;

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

  constructor() {
    this.timeLeft.set(this.clipSeconds());
    inject(DestroyRef).onDestroy(() => {
      this.clearTimers();
      this.player.stop();
    });
  }

  async start(): Promise<void> {
    this.clearTimers();
    this.player.stop();
    this.settings.set(this.settingsService.settings());
    this.score.set(0);
    this.round.set(0);
    this.usedIds.clear();
    this.question.set(null);
    this.selectedId.set(null);
    this.finishReason.set(null);
    this.error.set(null);
    this.timeLeft.set(this.clipSeconds());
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

  /** The player picked a choice. Only the first pick for each song counts. */
  answer(trackId: string): void {
    const question = this.question();
    if (this.phase() !== 'question' || !question) return;
    const correct = trackId === question.answer.id;
    this.selectedId.set(trackId);
    this.lastAnswerCorrect.set(correct);
    if (correct) this.score.update((score) => score + 1);
    this.phase.set('answered');
    this.revealTimeout = setTimeout(() => {
      this.revealTimeout = null;
      this.continue();
    }, REVEAL_MS);
  }

  /** Moves on after the answer has been shown. */
  continue(): void {
    if (this.phase() !== 'answered') return;
    this.clearRevealTimeout();
    if (this.settings().mode === 'infinite' && !this.lastAnswerCorrect()) {
      this.finish('wrong-answer');
    } else {
      this.nextQuestion();
    }
  }

  private nextQuestion(): void {
    if (this.settings().mode === 'quiz' && this.round() >= QUIZ_LENGTH) {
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
    this.clearTimers();
    this.player.stop();
    this.finishReason.set(reason);
    this.phase.set('finished');
  }

  /** One countdown per song. Starting a new one always stops the old one first. */
  private startTimer(): void {
    this.clearTimer();
    this.timer = setInterval(() => {
      this.timeLeft.update((seconds) => Math.max(0, seconds - 1));
      if (this.timeLeft() === 0) {
        // The clip is over. The question stays open until the player answers.
        this.clearTimer();
        this.player.stop();
      }
    }, 1000);
  }

  private clearTimer(): void {
    if (this.timer !== null) {
      clearInterval(this.timer);
      this.timer = null;
    }
  }

  private clearRevealTimeout(): void {
    if (this.revealTimeout !== null) {
      clearTimeout(this.revealTimeout);
      this.revealTimeout = null;
    }
  }

  private clearTimers(): void {
    this.clearTimer();
    this.clearRevealTimeout();
  }

  private async loadDemoTracks(fallback: readonly GameTrack[]): Promise<GameTrack[]> {
    if (this.demoPreviews) {
      const songs = await this.demoPreviews(this.random).catch(() => []);
      // Enough real songs for a full game: use them. Otherwise play the made-up songs.
      if (uniqueTracks(songs).length >= QUIZ_LENGTH + CHOICES_PER_QUESTION) return songs;
    }
    return [...fallback];
  }

  private loadTracks(settings: GameSettings): Promise<GameTrack[]> {
    if (this.demoTracks) {
      return this.loadDemoTracks(this.demoTracks);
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
