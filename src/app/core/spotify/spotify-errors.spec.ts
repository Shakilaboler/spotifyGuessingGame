import { HttpErrorResponse, HttpHeaders } from '@angular/common/http';

import { AuthError } from '../auth/spotify-auth.service';
import { describeSpotifyError } from './spotify-errors';

const httpError = (status: number, headers?: HttpHeaders) =>
  new HttpErrorResponse({ status, headers });

describe('describeSpotifyError', () => {
  it('explains network, auth, permission and server errors', () => {
    expect(describeSpotifyError(httpError(0))).toMatch(/internet connection/);
    expect(describeSpotifyError(httpError(401))).toMatch(/log in again/);
    expect(describeSpotifyError(httpError(403))).toMatch(/Development Mode/);
    expect(describeSpotifyError(httpError(503))).toMatch(/having trouble/);
  });

  it('uses Retry-After when Spotify rate limits', () => {
    expect(describeSpotifyError(httpError(429, new HttpHeaders({ 'Retry-After': '7' })))).toMatch(
      /7 seconds/,
    );
    expect(describeSpotifyError(httpError(429))).toMatch(/wait a moment/);
  });

  it('passes auth messages through and hides other details', () => {
    expect(describeSpotifyError(new AuthError('Please log in again.'))).toBe(
      'Please log in again.',
    );
    expect(describeSpotifyError(new Error('stack trace details'))).toBe(
      'Something went wrong. Please try again.',
    );
  });
});
