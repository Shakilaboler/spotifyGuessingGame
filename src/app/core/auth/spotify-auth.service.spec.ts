import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { createMemoryStore } from '../storage/key-value-store';
import { TEST_CONFIG, TestStores, testProviders } from '../../../testing/test-helpers';
import { AUTHORIZE_URL, AuthError, SpotifyAuthService, TOKEN_URL } from './spotify-auth.service';

describe('SpotifyAuthService', () => {
  let stores: TestStores;
  let http: HttpTestingController;

  function setup(): SpotifyAuthService {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ...testProviders(TEST_CONFIG, stores),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    return TestBed.inject(SpotifyAuthService);
  }

  beforeEach(() => {
    stores = { local: createMemoryStore(), session: createMemoryStore(), redirect: vi.fn() };
  });

  afterEach(() => {
    http?.verify();
    vi.useRealTimers();
  });

  async function loginAndGetState(auth: SpotifyAuthService): Promise<URL> {
    await auth.login();
    return new URL(stores.redirect.mock.calls[0]?.[0] as string);
  }

  it('sends the player to Spotify with a PKCE challenge and no secret', async () => {
    const url = await loginAndGetState(setup());
    expect(`${url.origin}${url.pathname}`).toBe(AUTHORIZE_URL);
    expect(url.searchParams.get('response_type')).toBe('code');
    expect(url.searchParams.get('client_id')).toBe(TEST_CONFIG.spotifyClientId);
    expect(url.searchParams.get('redirect_uri')).toBe(TEST_CONFIG.spotifyRedirectUri);
    expect(url.searchParams.get('code_challenge_method')).toBe('S256');
    expect(url.searchParams.get('code_challenge')).toMatch(/^[A-Za-z0-9\-_]{43}$/);
    expect(url.searchParams.get('state')).toBeTruthy();
    expect(url.searchParams.get('scope')).toContain('user-top-read');
    expect(url.toString()).not.toContain('secret');
  });

  it('refuses to log in without a client id', async () => {
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        ...testProviders({ ...TEST_CONFIG, spotifyClientId: '' }, stores),
      ],
    });
    const auth = TestBed.inject(SpotifyAuthService);
    expect(auth.isConfigured).toBe(false);
    await expect(auth.login()).rejects.toBeInstanceOf(AuthError);
    expect(stores.redirect).not.toHaveBeenCalled();
  });

  it('trades the code for tokens with the verifier', async () => {
    const auth = setup();
    const url = await loginAndGetState(auth);
    const state = url.searchParams.get('state');

    const done = auth.handleCallback({ code: 'the-code', state, error: null });
    const request = http.expectOne(TOKEN_URL);
    expect(request.request.method).toBe('POST');
    const body = new URLSearchParams(request.request.body as string);
    expect(body.get('grant_type')).toBe('authorization_code');
    expect(body.get('code')).toBe('the-code');
    expect(body.get('code_verifier')).toMatch(/^[A-Za-z0-9\-_]{64}$/);
    expect(body.has('client_secret')).toBe(false);
    request.flush({
      access_token: 'access-1',
      token_type: 'Bearer',
      expires_in: 3600,
      refresh_token: 'refresh-1',
      scope: 'user-top-read streaming',
    });
    await done;

    expect(auth.isLoggedIn()).toBe(true);
    expect(auth.scopes().has('streaming')).toBe(true);
    await expect(auth.getAccessToken()).resolves.toBe('access-1');
  });

  it('rejects a callback whose state does not match', async () => {
    const auth = setup();
    await loginAndGetState(auth);
    await expect(
      auth.handleCallback({ code: 'the-code', state: 'forged', error: null }),
    ).rejects.toThrow(/did not match/);
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('cannot reuse a verifier after a callback', async () => {
    const auth = setup();
    const state = (await loginAndGetState(auth)).searchParams.get('state');
    await expect(auth.handleCallback({ code: null, state, error: null })).rejects.toThrow();
    await expect(auth.handleCallback({ code: 'x', state, error: null })).rejects.toThrow(/expired/);
  });

  it('explains when the player declines access', async () => {
    const auth = setup();
    await loginAndGetState(auth);
    await expect(
      auth.handleCallback({ code: null, state: null, error: 'access_denied' }),
    ).rejects.toThrow(/chose not to connect/);
  });

  it('refreshes an expired token and keeps the old refresh token', async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-01-01T00:00:00Z'));
    stores.session.setItem(
      'whos-who.token',
      JSON.stringify({
        accessToken: 'old',
        refreshToken: 'refresh-1',
        expiresAt: Date.now() + 30_000,
        scope: '',
      }),
    );
    const auth = setup();

    const pending = auth.getAccessToken();
    const request = http.expectOne(TOKEN_URL);
    const body = new URLSearchParams(request.request.body as string);
    expect(body.get('grant_type')).toBe('refresh_token');
    expect(body.get('refresh_token')).toBe('refresh-1');
    request.flush({ access_token: 'new', token_type: 'Bearer', expires_in: 3600 });

    await expect(pending).resolves.toBe('new');
    const saved = JSON.parse(stores.session.getItem('whos-who.token') ?? '{}');
    expect(saved.refreshToken).toBe('refresh-1');
  });

  it('logs out when the refresh fails', async () => {
    stores.session.setItem(
      'whos-who.token',
      JSON.stringify({ accessToken: 'old', refreshToken: 'r', expiresAt: 0, scope: '' }),
    );
    const auth = setup();
    const pending = auth.getAccessToken();
    http.expectOne(TOKEN_URL).flush({ error: 'invalid_grant' }, { status: 400, statusText: 'Bad' });
    await expect(pending).resolves.toBeNull();
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('ignores a corrupted stored token', () => {
    stores.session.setItem('whos-who.token', '{not json');
    expect(setup().isLoggedIn()).toBe(false);
  });
});
