import { DatePipe } from '@angular/common';
import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SpotifyAuthService } from '../../core/auth/spotify-auth.service';
import { LeaderboardService } from '../../game/leaderboard.service';

@Component({
  selector: 'app-leaderboard-page',
  imports: [DatePipe, RouterLink],
  templateUrl: './leaderboard-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaderboardPage {
  protected readonly leaderboard = inject(LeaderboardService);
  protected readonly auth = inject(SpotifyAuthService);
  protected readonly confirming = signal(false);
  protected readonly message = signal('');

  protected clear(): void {
    this.leaderboard.clear();
    this.confirming.set(false);
    this.message.set('The leaderboard is now empty.');
  }
}
