import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';

import { SpotifyAuthService } from '../../core/auth/spotify-auth.service';
import {
  CLIP_SECONDS,
  Difficulty,
  GENRES,
  GameMode,
  GameSettingsService,
  QUIZ_LENGTHS,
  TrackSource,
} from '../../game/game-settings.service';

@Component({
  selector: 'app-settings-page',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './settings-page.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SettingsPage {
  private readonly settingsService = inject(GameSettingsService);
  protected readonly auth = inject(SpotifyAuthService);

  protected readonly genres = GENRES;
  protected readonly quizLengths = QUIZ_LENGTHS;
  protected readonly clipSeconds = CLIP_SECONDS;
  protected readonly savedMessage = signal('');

  protected readonly form = inject(NonNullableFormBuilder).group({
    mode: this.settingsService.settings().mode as GameMode,
    quizLength: this.settingsService.settings().quizLength,
    difficulty: this.settingsService.settings().difficulty as Difficulty,
    source: this.settingsService.settings().source as TrackSource,
    genre: this.settingsService.settings().genre,
  });

  protected save(): void {
    this.settingsService.update(this.form.getRawValue());
    this.savedMessage.set('Settings saved. They will be used for your next game.');
  }

  protected reset(): void {
    this.settingsService.reset();
    this.form.setValue(this.settingsService.settings());
    this.savedMessage.set('Settings reset to the defaults.');
  }
}
