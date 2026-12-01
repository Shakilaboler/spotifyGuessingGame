import { InjectionToken } from '@angular/core';

/** Runtime settings loaded from app-config.json before the app starts. */
export interface AppConfig {
  /** Spotify Client ID. Public by design. Empty when the app is not set up yet. */
  readonly spotifyClientId: string;
  /** Redirect URI registered in the Spotify dashboard. */
  readonly spotifyRedirectUri: string;
}

export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

const CLIENT_ID_PATTERN = /^[A-Za-z0-9]{32}$/;

/** Validates untrusted JSON and fills in safe defaults. */
export function normalizeConfig(raw: unknown, origin: string): AppConfig {
  const source = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const clientId =
    typeof source['spotifyClientId'] === 'string' ? source['spotifyClientId'].trim() : '';
  const redirect =
    typeof source['spotifyRedirectUri'] === 'string' ? source['spotifyRedirectUri'].trim() : '';

  return {
    spotifyClientId: CLIENT_ID_PATTERN.test(clientId) ? clientId : '',
    spotifyRedirectUri: redirect || `${origin}/callback`,
  };
}

/**
 * The app's own URL without a trailing slash, for example https://example.com/game.
 * It follows the base href, so the default redirect works when the app lives in a sub-folder.
 */
export function appBaseUrl(baseUri: string = document.baseURI): string {
  return new URL('.', baseUri).href.replace(/\/$/, '');
}

/** Loads app-config.json. Falls back to an unconfigured app instead of failing to start. */
export async function loadAppConfig(
  fetchFn: typeof fetch = fetch,
  origin: string = appBaseUrl(),
): Promise<AppConfig> {
  try {
    const response = await fetchFn('app-config.json', { cache: 'no-store' });
    if (!response.ok) {
      return normalizeConfig({}, origin);
    }
    return normalizeConfig(await response.json(), origin);
  } catch {
    return normalizeConfig({}, origin);
  }
}
