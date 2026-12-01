import {
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { GameStore } from '../../game/game.store';
import { LeaderboardService, MAX_NAME_LENGTH } from '../../game/leaderboard.service';
import { BrowserClipPlayer } from '../../game/playback/browser-clip-player';
import { CLIP_PLAYER } from '../../game/playback/clip-player';
import { choiceLabel } from '../../game/question-builder';
import { GameTrack } from '../../core/spotify/spotify-models';

@Component({
  selector: 'app-play-page',
  imports: [FormsModule, RouterLink],
  templateUrl: './play-page.html',
  styleUrl: './play-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
  providers: [GameStore, { provide: CLIP_PLAYER, useClass: BrowserClipPlayer }],
})
export class PlayPage implements OnInit {
  protected readonly game = inject(GameStore);
  protected readonly player = inject(CLIP_PLAYER);
  protected readonly leaderboard = inject(LeaderboardService);
  private readonly injector = inject(Injector);

  protected readonly label = choiceLabel;
  protected readonly maxNameLength = MAX_NAME_LENGTH;
  protected readonly playerName = signal('');
  protected readonly savedRank = signal<number | null>(null);
  protected readonly saveError = signal('');
  protected readonly preparing = signal(true);

  private readonly heading = viewChild<ElementRef<HTMLElement>>('focusTarget');

  /** Album art gets clearer as time runs out when there is no sound to go on. */
  protected readonly artBlur = computed(() => {
    if (this.game.phase() !== 'question') return 0;
    if (this.player.source() !== 'none') return 40;
    const ratio = this.game.timeLeft() / this.game.clipSeconds();
    return Math.round(6 + ratio * 34);
  });

  protected readonly timePercent = computed(
    () => (this.game.timeLeft() / this.game.clipSeconds()) * 100,
  );

  async ngOnInit(): Promise<void> {
    // Connect the in-page Spotify player while the start screen is showing.
    await this.player.prepare();
    this.preparing.set(false);
  }

  protected async start(): Promise<void> {
    this.player.unlock();
    this.savedRank.set(null);
    this.saveError.set('');
    await this.game.start();
    this.focusHeading();
  }

  protected choose(track: GameTrack): void {
    this.game.answer(track.id);
    this.focusHeading();
  }

  protected next(): void {
    this.game.continue();
    this.focusHeading();
  }

  protected choiceState(track: GameTrack): 'correct' | 'wrong' | 'neutral' {
    if (this.game.phase() !== 'answered') return 'neutral';
    if (track.id === this.game.question()?.answer.id) return 'correct';
    return track.id === this.game.selectedId() ? 'wrong' : 'neutral';
  }

  protected saveScore(): void {
    const rank = this.leaderboard.add(
      this.playerName(),
      this.game.score(),
      this.game.settings().mode,
    );
    if (rank === null) {
      this.saveError.set('Enter a name to save your score.');
      return;
    }
    this.saveError.set('');
    this.savedRank.set(rank);
  }

  /** Moves keyboard and screen reader focus to the new content after each step. */
  private focusHeading(): void {
    afterNextRender(() => this.heading()?.nativeElement.focus(), { injector: this.injector });
  }
}
