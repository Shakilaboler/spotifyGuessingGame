import { Location } from '@angular/common';
import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { SpotifyAuthService } from '../../core/auth/spotify-auth.service';
import { describeSpotifyError } from '../../core/spotify/spotify-errors';

/** Spotify sends the player back here after login. */
@Component({
  selector: 'app-callback-page',
  imports: [RouterLink],
  template: `
    <section class="card narrow" aria-labelledby="callback-title">
      <h1 id="callback-title">Connecting to Spotify</h1>
      @if (error(); as message) {
        <p class="error" role="alert">{{ message }}</p>
        <a class="btn btn-primary" routerLink="/">Back to start</a>
      } @else {
        <p role="status" class="loading">
          <span class="spinner" aria-hidden="true"></span>Finishing login...
        </p>
      }
    </section>
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CallbackPage implements OnInit {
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
}
