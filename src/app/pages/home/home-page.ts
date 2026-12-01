import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import { SpotifyAuthService } from '../../core/auth/spotify-auth.service';
import { describeSpotifyError } from '../../core/spotify/spotify-errors';
import { CLIP_SECONDS, GENRES, GameSettingsService } from '../../game/game-settings.service';

@Component({
  selector: 'app-home-page',
  imports: [RouterLink],
  templateUrl: './home-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomePage {
  protected readonly auth = inject(SpotifyAuthService);
  private readonly settings = inject(GameSettingsService).settings;

  protected readonly redirecting = signal(false);
  protected readonly error = signal<string | null>(null);

  protected readonly summary = computed(() => {
    const s = this.settings();
    const mode = s.mode === 'quiz' ? `Quiz of ${s.quizLength} songs` : 'Endless mode';
    const source =
      s.source === 'top'
        ? 'your top tracks'
        : s.source === 'saved'
          ? 'your Liked Songs'
          : `${GENRES.find((g) => g.value === s.genre)?.label ?? s.genre} songs`;
    return `${mode} from ${source}. ${CLIP_SECONDS[s.difficulty]} seconds per song.`;
  });

  protected async login(): Promise<void> {
    this.error.set(null);
    this.redirecting.set(true);
    try {
      await this.auth.login();
    } catch (error) {
      this.redirecting.set(false);
      this.error.set(describeSpotifyError(error));
    }
  }
}
