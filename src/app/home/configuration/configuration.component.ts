import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { SpotifyAuthService } from '../../core/auth/spotify-auth.service';
import { GameLauncherService } from '../../game/game-launcher.service';
import {
  Difficulty,
  GENRES,
  GameMode,
  GameSettingsService,
  TrackSource,
} from '../../game/game-settings.service';

@Component({
  selector: 'app-configuration',
  imports: [FormsModule],
  templateUrl: './configuration.component.html',
  styleUrl: './configuration.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfigurationComponent {
  private readonly router = inject(Router);
  private readonly gameConfigService = inject(GameSettingsService);
  protected readonly auth = inject(SpotifyAuthService);
  protected readonly launcher = inject(GameLauncherService);
  protected readonly genres = GENRES;

  // The form starts from the saved configuration, so choices persist between visits.
  private readonly saved = this.gameConfigService.settings();
  protected readonly gameplayMode = signal<GameMode>(this.saved.mode);
  protected readonly selectedDifficulty = signal<Difficulty>(this.saved.difficulty);
  protected readonly songSource = signal<TrackSource>(this.saved.source);
  protected readonly genre = signal(this.saved.genre);

  protected submitConfig(): void {
    this.gameConfigService.update({
      mode: this.gameplayMode(),
      difficulty: this.selectedDifficulty(),
      source: this.songSource(),
      genre: this.genre(),
    });
    void this.launcher.play();
  }

  protected navigateToHome(): void {
    void this.router.navigate(['/home']);
  }
}
