import { HttpErrorResponse, HttpInterceptorFn, HttpRequest } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, from, switchMap, throwError } from 'rxjs';

import { SPOTIFY_API_ROOT } from '../spotify/spotify-api.service';
import { SpotifyAuthService } from './spotify-auth.service';

const withToken = (request: HttpRequest<unknown>, token: string | null) =>
  token ? request.clone({ setHeaders: { Authorization: `Bearer ${token}` } }) : request;

/**
 * Adds the bearer token to Spotify Web API calls only.
 * On a 401 it refreshes the token once and retries the request.
 */
export const spotifyAuthInterceptor: HttpInterceptorFn = (request, next) => {
  if (!request.url.startsWith(SPOTIFY_API_ROOT)) {
    return next(request);
  }
  const auth = inject(SpotifyAuthService);

  return from(auth.getAccessToken()).pipe(
    switchMap((token) => next(withToken(request, token))),
    catchError((error: unknown) => {
      if (!(error instanceof HttpErrorResponse) || error.status !== 401) {
        return throwError(() => error);
      }
      return from(auth.refresh()).pipe(
        switchMap((token) => (token ? next(withToken(request, token)) : throwError(() => error))),
      );
    }),
  );
};
