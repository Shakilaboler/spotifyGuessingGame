import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';

import { SpotifyAuthService } from './spotify-auth.service';

/** Pages that call Spotify need a logged in player. Others go back to the start page. */
export const authGuard: CanActivateFn = () => {
  const auth = inject(SpotifyAuthService);
  return auth.isLoggedIn() ? true : inject(Router).createUrlTree(['/']);
};
