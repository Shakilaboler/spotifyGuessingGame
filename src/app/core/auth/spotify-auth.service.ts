import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Injectable, computed, inject, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { APP_CONFIG } from '../config/app-config';
import { SESSION_STORE } from '../storage/key-value-store';
import { BROWSER_REDIRECT } from './browser-redirect';
import { createCodeChallenge, createCodeVerifier, randomString } from './pkce';

export const AUTHORIZE_URL = 'https://accounts.spotify.com/authorize';
export const TOKEN_URL = 'https://accounts.spotify.com/api/token';

/** Only the permissions the game uses. */
export const SPOTIFY_SCOPES = [
  'user-top-read',
  'user-library-read',
  'streaming',
  'user-read-email',
  'user-read-private',
  'user-read-playback-state',
  'user-modify-playback-state',
] as const;

const VERIFIER_KEY = 'whos-who.pkce-verifier';
const STATE_KEY = 'whos-who.pkce-state';
const TOKEN_KEY = 'whos-who.token';

/** Refresh this many milliseconds before the token really expires. */
const EXPIRY_MARGIN_MS = 60_000;

interface TokenResponse {
  access_token: string;
  token_type: string;
  scope?: string;
  expires_in: number;
  refresh_token?: string;
}

export interface StoredToken {
  accessToken: string;
  refreshToken: string | null;
  expiresAt: number;
  scope: string;
}

export interface CallbackParams {
  code: string | null;
  state: string | null;
  error: string | null;
}

/** A login problem with a message that is safe to show to the player. */
export class AuthError extends Error {
  override readonly name = 'AuthError';
}

function isStoredToken(value: unknown): value is StoredToken {
  if (typeof value !== 'object' || value === null) return false;
  const token = value as Record<string, unknown>;
  return (
    typeof token['accessToken'] === 'string' &&
    typeof token['expiresAt'] === 'number' &&
    typeof token['scope'] === 'string' &&
    (token['refreshToken'] === null || typeof token['refreshToken'] === 'string')
  );
}

/**
 * Spotify login with the Authorization Code flow and PKCE.
 * No client secret exists in the browser. Tokens live in sessionStorage for this tab only.
 */
@Injectable({ providedIn: 'root' })
export class SpotifyAuthService {
  private readonly config = inject(APP_CONFIG);
  private readonly http = inject(HttpClient);
  private readonly store = inject(SESSION_STORE);
  private readonly redirect = inject(BROWSER_REDIRECT);

  private readonly token = signal<StoredToken | null>(this.readToken());
  private refreshInFlight: Promise<string | null> | null = null;

  readonly isConfigured = this.config.spotifyClientId !== '';
  readonly isLoggedIn = computed(() => this.token() !== null);
  readonly scopes = computed(() => new Set(this.token()?.scope.split(' ') ?? []));

  /** Starts login. The browser leaves the app and comes back to /callback. */
  async login(): Promise<void> {
    if (!this.isConfigured) {
      throw new AuthError('This copy of the game has no Spotify Client ID yet.');
    }
    const verifier = createCodeVerifier();
    const state = randomString(32);
    const challenge = await createCodeChallenge(verifier);
    this.store.setItem(VERIFIER_KEY, verifier);
    this.store.setItem(STATE_KEY, state);

    const params = new URLSearchParams({
      client_id: this.config.spotifyClientId,
      response_type: 'code',
      redirect_uri: this.config.spotifyRedirectUri,
      scope: SPOTIFY_SCOPES.join(' '),
      code_challenge_method: 'S256',
      code_challenge: challenge,
      state,
    });
    this.redirect(`${AUTHORIZE_URL}?${params.toString()}`);
  }

  /** Finishes login on the /callback page by trading the code for tokens. */
  async handleCallback(params: CallbackParams): Promise<void> {
    const expectedState = this.store.getItem(STATE_KEY);
    const verifier = this.store.getItem(VERIFIER_KEY);
    // A verifier is single use. Remove it before anything else can fail.
    this.store.removeItem(STATE_KEY);
    this.store.removeItem(VERIFIER_KEY);

    if (params.error) {
      throw new AuthError(
        params.error === 'access_denied'
          ? 'You chose not to connect Spotify. You can try again any time.'
          : `Spotify could not log you in (${params.error}).`,
      );
    }
    if (!params.code || !params.state || !expectedState || !verifier) {
      throw new AuthError('The login link is incomplete or expired. Please log in again.');
    }
    if (params.state !== expectedState) {
      throw new AuthError(
        'The login response did not match this browser tab. Please log in again.',
      );
    }

    const body = new URLSearchParams({
      grant_type: 'authorization_code',
      code: params.code,
      redirect_uri: this.config.spotifyRedirectUri,
      client_id: this.config.spotifyClientId,
      code_verifier: verifier,
    });
    try {
      const response = await firstValueFrom(
        this.http.post<TokenResponse>(TOKEN_URL, body.toString(), { headers: this.formHeaders() }),
      );
      this.saveToken(response, null);
    } catch {
      throw new AuthError('Spotify did not accept the login. Please try again.');
    }
  }

  /** A valid access token, refreshed first when it is about to expire. Null when logged out. */
  async getAccessToken(): Promise<string | null> {
    const current = this.token();
    if (!current) return null;
    if (Date.now() < current.expiresAt - EXPIRY_MARGIN_MS) {
      return current.accessToken;
    }
    return this.refresh();
  }

  /** Gets a new access token with the refresh token. Concurrent calls share one request. */
  refresh(): Promise<string | null> {
    this.refreshInFlight ??= this.doRefresh().finally(() => {
      this.refreshInFlight = null;
    });
    return this.refreshInFlight;
  }

  logout(): void {
    this.store.removeItem(TOKEN_KEY);
    this.token.set(null);
  }

  private async doRefresh(): Promise<string | null> {
    const refreshToken = this.token()?.refreshToken;
    if (!refreshToken) {
      this.logout();
      return null;
    }
    const body = new URLSearchParams({
      grant_type: 'refresh_token',
      refresh_token: refreshToken,
      client_id: this.config.spotifyClientId,
    });
    try {
      const response = await firstValueFrom(
        this.http.post<TokenResponse>(TOKEN_URL, body.toString(), { headers: this.formHeaders() }),
      );
      return this.saveToken(response, refreshToken).accessToken;
    } catch {
      this.logout();
      return null;
    }
  }

  private saveToken(response: TokenResponse, previousRefreshToken: string | null): StoredToken {
    const stored: StoredToken = {
      accessToken: response.access_token,
      // Spotify may or may not rotate the refresh token. Keep the old one if it does not.
      refreshToken: response.refresh_token ?? previousRefreshToken,
      expiresAt: Date.now() + response.expires_in * 1000,
      scope: response.scope ?? '',
    };
    this.store.setItem(TOKEN_KEY, JSON.stringify(stored));
    this.token.set(stored);
    return stored;
  }

  private readToken(): StoredToken | null {
    const raw = this.store.getItem(TOKEN_KEY);
    if (!raw) return null;
    try {
      const parsed: unknown = JSON.parse(raw);
      return isStoredToken(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }

  private formHeaders(): HttpHeaders {
    return new HttpHeaders({ 'Content-Type': 'application/x-www-form-urlencoded' });
  }
}
