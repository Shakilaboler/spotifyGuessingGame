import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';

import { spotifyAuthInterceptor } from '../auth/spotify-auth.interceptor';
import { SpotifyAuthService, TOKEN_URL } from '../auth/spotify-auth.service';
import { createMemoryStore } from '../storage/key-value-store';
import { TEST_CONFIG, testProviders } from '../../../testing/test-helpers';
import { SPOTIFY_API_ROOT, SpotifyApiService, toGameTrack } from './spotify-api.service';
import { SpotifyTrack } from './spotify-models';

function rawTrack(id: string | null, extra: Partial<SpotifyTrack> = {}): SpotifyTrack {
  return {
    id,
    uri: `spotify:track:${id}`,
    name: `Song ${id}`,
    duration_ms: 180_000,
    preview_url: null,
    artists: [
      { id: 'a1', name: 'First' },
      { id: 'a2', name: 'Second' },
    ],
    album: {
      name: 'Album',
      images: [
        { url: 'small.jpg', width: 64, height: 64 },
        { url: 'large.jpg', width: 640, height: 640 },
      ],
    },
    ...extra,
  };
}

describe('toGameTrack', () => {
  it('maps the fields the game needs and picks the largest image', () => {
    expect(toGameTrack(rawTrack('t1'))).toEqual({
      id: 't1',
      uri: 'spotify:track:t1',
      name: 'Song t1',
      artists: 'First, Second',
      albumName: 'Album',
      albumArtUrl: 'large.jpg',
      previewUrl: null,
      durationMs: 180_000,
    });
  });

  it('skips tracks the game cannot use', () => {
    expect(toGameTrack(null)).toBeNull();
    expect(toGameTrack(rawTrack(null))).toBeNull();
    expect(toGameTrack(rawTrack('local', { is_local: true }))).toBeNull();
    expect(toGameTrack(rawTrack('x', { artists: [] }))).toBeNull();
  });
});

describe('SpotifyApiService', () => {
  let http: HttpTestingController;
  let api: SpotifyApiService;
  const session = createMemoryStore();

  beforeEach(() => {
    session.setItem(
      'whos-who.token',
      JSON.stringify({
        accessToken: 'token-1',
        refreshToken: 'refresh-1',
        expiresAt: Date.now() + 3_600_000,
        scope: 'user-top-read',
      }),
    );
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([spotifyAuthInterceptor])),
        provideHttpClientTesting(),
        ...testProviders(TEST_CONFIG, {
          local: createMemoryStore(),
          session,
          redirect: vi.fn(),
        }),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    api = TestBed.inject(SpotifyApiService);
  });

  afterEach(() => http.verify());

  // The interceptor awaits the token first, so requests appear one microtask later.
  const tick = () => new Promise((resolve) => setTimeout(resolve));

  it('reads top tracks with the bearer token', async () => {
    const result = api.getTopTracks();
    await tick();
    const request = http.expectOne((r) => r.url === `${SPOTIFY_API_ROOT}/me/top/tracks`);
    expect(request.request.headers.get('Authorization')).toBe('Bearer token-1');
    expect(request.request.params.get('limit')).toBe('50');
    request.flush({ items: [rawTrack('a'), rawTrack(null)], total: 2, next: null });
    await expect(result).resolves.toHaveLength(1);
  });

  it('reads saved tracks', async () => {
    const result = api.getSavedTracks();
    await tick();
    http
      .expectOne((r) => r.url === `${SPOTIFY_API_ROOT}/me/tracks`)
      .flush({
        items: [
          { added_at: '', track: rawTrack('a') },
          { added_at: '', track: null },
        ],
        total: 2,
        next: null,
      });
    await expect(result).resolves.toEqual([expect.objectContaining({ id: 'a' })]);
  });

  it('searches a genre in pages of 10', async () => {
    const result = api.searchGenre('pop', 2);
    await tick();
    const requests = http.match((r) => r.url === `${SPOTIFY_API_ROOT}/search`);
    expect(requests).toHaveLength(2);
    expect(requests[0]?.request.params.get('q')).toBe('genre:"pop"');
    expect(requests[0]?.request.params.get('limit')).toBe('10');
    expect(requests[1]?.request.params.get('offset')).toBe('10');
    requests[0]?.flush({ tracks: { items: [rawTrack('a')], total: 1, next: null } });
    requests[1]?.flush({ tracks: { items: [rawTrack('b')], total: 1, next: null } });
    await expect(result).resolves.toHaveLength(2);
  });

  it('refreshes the token once after a 401 and retries', async () => {
    const auth = TestBed.inject(SpotifyAuthService);
    const result = api.getTopTracks();
    await tick();
    http
      .expectOne((r) => r.url.endsWith('/me/top/tracks'))
      .flush({}, { status: 401, statusText: 'Unauthorized' });
    await tick();
    http
      .expectOne(TOKEN_URL)
      .flush({ access_token: 'token-2', token_type: 'Bearer', expires_in: 3600 });
    await tick();
    const retry = http.expectOne((r) => r.url.endsWith('/me/top/tracks'));
    expect(retry.request.headers.get('Authorization')).toBe('Bearer token-2');
    retry.flush({ items: [rawTrack('a')], total: 1, next: null });
    await expect(result).resolves.toHaveLength(1);
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('does not add the token to other hosts', async () => {
    const client = TestBed.inject((await import('@angular/common/http')).HttpClient);
    client.get('https://example.com/data').subscribe();
    const request = http.expectOne('https://example.com/data');
    expect(request.request.headers.has('Authorization')).toBe(false);
    request.flush({});
  });
});
