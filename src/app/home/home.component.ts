import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { Router } from '@angular/router';

import { SpotifyAuthService } from '../core/auth/spotify-auth.service';
import { GameLauncherService } from '../game/game-launcher.service';

@Component({
  selector: 'app-home',
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class HomeComponent {
  private readonly router = inject(Router);
  protected readonly auth = inject(SpotifyAuthService);
  protected readonly launcher = inject(GameLauncherService);

  protected navigateToPlay(): void {
    void this.launcher.play();
  }

  protected playDemo(): void {
    void this.launcher.playDemo();
  }

  protected navigateToConfig(): void {
    void this.router.navigate(['/configure']);
  }

  protected logout(): void {
    this.auth.logout();
  }
}
