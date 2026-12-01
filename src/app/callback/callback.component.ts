import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';

import { SpotifyAuthService } from '../core/auth/spotify-auth.service';
import { describeSpotifyError } from '../core/spotify/spotify-errors';

/** Spotify sends the player back here after login. Styled like the configuration card. */
@Component({
  selector: 'app-callback',
  templateUrl: './callback.component.html',
  styleUrl: './callback.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CallbackComponent implements OnInit {
  private readonly auth = inject(SpotifyAuthService);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly location = inject(Location);

  protected readonly error = signal<string | null>(null);

  async ngOnInit(): Promise<void> {
    const params = this.route.snapshot.queryParamMap;
    try {
      await this.auth.handleCallback({
        code: params.get('code'),
        state: params.get('state'),
        error: params.get('error'),
      });
      // replaceUrl keeps the one-time code out of browser history.
      await this.router.navigateByUrl('/play', { replaceUrl: true });
    } catch (error) {
      this.error.set(describeSpotifyError(error));
      // Remove the used code from the address bar.
      this.location.replaceState('/callback');
    }
  }

  protected navigateToHome(): void {
    void this.router.navigate(['/home']);
  }
}
