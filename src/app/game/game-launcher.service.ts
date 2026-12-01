import { Injectable, inject, signal } from '@angular/core';
import { Router } from '@angular/router';

import { SpotifyAuthService } from '../core/auth/spotify-auth.service';
import { describeSpotifyError } from '../core/spotify/spotify-errors';

/**
 * Starts a game from the Play Game, Start Game and Play Again! buttons.
 * - Logged in to Spotify: play with Spotify songs.
 * - Spotify login not set up on this copy (for example the public demo site): play the demo.
 * - Spotify login set up but not logged in: log in first. Spotify sends the player back to /play.
 */
@Injectable({ providedIn: 'root' })
export class GameLauncherService {
  private readonly auth = inject(SpotifyAuthService);
  private readonly router = inject(Router);

  readonly error = signal<string | null>(null);

  /** True when the player could log in, so a separate demo button makes sense. */
  get offersDemo(): boolean {
    return this.auth.isConfigured && !this.auth.isLoggedIn();
  }

  async play(): Promise<void> {
    this.error.set(null);
    if (this.auth.isLoggedIn()) {
      await this.router.navigate(['/play']);
    } else if (!this.auth.isConfigured) {
      await this.router.navigate(['/demo']);
    } else {
      try {
        await this.auth.login();
      } catch (error) {
        this.error.set(describeSpotifyError(error));
      }
    }
  }

  async playDemo(): Promise<void> {
    this.error.set(null);
    await this.router.navigate(['/demo']);
  }
}
