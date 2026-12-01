import { HttpErrorResponse } from '@angular/common/http';

/** Turns any error from a Spotify call into a short message a player can act on. */
export function describeSpotifyError(error: unknown): string {
  if (error instanceof HttpErrorResponse) {
    switch (error.status) {
      case 0:
        return 'Could not reach Spotify. Check your internet connection and try again.';
      case 401:
        return 'Your Spotify session ended. Please log in again.';
      case 403:
        return 'Spotify refused the request. Apps in Development Mode only work for accounts the app owner has added in the Spotify dashboard.';
      case 404:
        return 'Spotify could not find that item.';
      case 429: {
        const wait = Number(error.headers?.get('Retry-After'));
        return Number.isFinite(wait) && wait > 0
          ? `Spotify is busy. Please wait ${wait} seconds and try again.`
          : 'Spotify is busy. Please wait a moment and try again.';
      }
      default:
        return error.status >= 500
          ? 'Spotify is having trouble right now. Please try again soon.'
          : 'Something went wrong while talking to Spotify. Please try again.';
    }
  }
  if (error instanceof Error && error.name === 'AuthError') {
    return error.message;
  }
  return 'Something went wrong. Please try again.';
}
