import {
  ChangeDetectionStrategy,
  Component,
  OnInit,
  computed,
  effect,
  inject,
  untracked,
} from '@angular/core';
import { Router } from '@angular/router';

import { GameTrack } from '../../core/spotify/spotify-models';
import { AnswerTrackerService } from '../../game/answer-tracker.service';
import { DEMO_TRACKS } from '../../game/demo/demo-tracks';
import { GameStore } from '../../game/game.store';
import { BrowserClipPlayer } from '../../game/playback/browser-clip-player';
import { CLIP_PLAYER } from '../../game/playback/clip-player';
import { PreviewClipPlayer } from '../../game/playback/preview-clip-player';
import { choiceLabel } from '../../game/question-builder';
import { AudioPlayerComponent } from '../audio-player/audio-player.component';
import { TimerComponent } from '../timer/timer.component';

/** Lowest opacity of the "?" cover when a song has no sound and the cover is the clue. */
const MIN_OVERLAY_OPACITY = 0.3;

@Component({
  selector: 'app-game-play',
  imports: [AudioPlayerComponent, TimerComponent],
  templateUrl: './game-play.component.html',
  styleUrl: './game-play.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [
    GameStore,
    {
      provide: CLIP_PLAYER,
      // Demo mode has no Spotify login, so it plays song previews and never loads the Spotify player.
      useFactory: () =>
        inject(DEMO_TRACKS, { optional: true }) ? new PreviewClipPlayer() : new BrowserClipPlayer(),
    },
  ],
})
export class GamePlayComponent implements OnInit {
  protected readonly game = inject(GameStore);
  private readonly player = inject(CLIP_PLAYER);
  private readonly router = inject(Router);
  private readonly answerTracker = inject(AnswerTrackerService);
  /** True on the demo route, which plays song previews without Spotify. */
  private readonly demo = inject(DEMO_TRACKS, { optional: true }) !== null;

  protected readonly label = choiceLabel;
  protected readonly currentTrack = computed(() => this.game.question()?.answer ?? null);
  protected readonly answers = computed(() => this.game.question()?.choices ?? []);
  protected readonly showAlbumArt = computed(() => this.game.phase() === 'answered');
  protected readonly isLoading = this.showAlbumArt;
  protected readonly isCorrectAnswer = this.game.lastAnswerCorrect;
  protected readonly answerMessage = computed(() =>
    this.isCorrectAnswer() ? 'Correct!' : 'Incorrect!',
  );

  /** Fully covered while music plays. Without sound, the cover shows through as time runs out. */
  protected readonly overlayOpacity = computed(() => {
    if (this.game.phase() !== 'question' || this.player.source() !== 'none') return 1;
    const left = this.game.timeLeft() / this.game.clipSeconds();
    return MIN_OVERLAY_OPACITY + (1 - MIN_OVERLAY_OPACITY) * left;
  });

  constructor() {
    // The game is over: show the score on the leaderboard page.
    effect(() => {
      if (this.game.phase() !== 'finished') return;
      untracked(() => {
        this.answerTracker.record(
          this.game.score(),
          this.game.settings().mode,
          this.demo ? '/demo' : '/play',
        );
        void this.router.navigate(['/leaderboard']);
      });
    });
  }

  async ngOnInit(): Promise<void> {
    // Connects the in-page Spotify player when one is possible. Demo mode returns at once.
    await this.player.prepare();
    await this.game.start();
  }

  protected onAnswerSelect(answer: GameTrack): void {
    this.game.answer(answer.id);
  }

  protected navigateToHome(): void {
    void this.router.navigate(['/home']);
  }
}
