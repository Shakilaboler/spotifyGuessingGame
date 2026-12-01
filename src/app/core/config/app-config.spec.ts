import { appBaseUrl, loadAppConfig, normalizeConfig } from './app-config';

const ORIGIN = 'http://127.0.0.1:4200';
const CLIENT_ID = 'abcdef0123456789abcdef0123456789';

describe('app config', () => {
  it('keeps a valid client id and redirect uri', () => {
    expect(
      normalizeConfig(
        { spotifyClientId: ` ${CLIENT_ID} `, spotifyRedirectUri: 'https://example.com/callback' },
        ORIGIN,
      ),
    ).toEqual({ spotifyClientId: CLIENT_ID, spotifyRedirectUri: 'https://example.com/callback' });
  });

  it('rejects placeholder client ids and defaults the redirect uri', () => {
    expect(normalizeConfig({ spotifyClientId: 'your-spotify-client-id' }, ORIGIN)).toEqual({
      spotifyClientId: '',
      spotifyRedirectUri: `${ORIGIN}/callback`,
    });
  });

  it('builds the app base url from the base href', () => {
    expect(appBaseUrl('https://example.github.io/game/')).toBe('https://example.github.io/game');
    expect(appBaseUrl('https://example.github.io/game/play')).toBe(
      'https://example.github.io/game',
    );
    expect(appBaseUrl(`${ORIGIN}/`)).toBe(ORIGIN);
  });

  it('handles junk input', () => {
    expect(normalizeConfig('nope', ORIGIN).spotifyClientId).toBe('');
    expect(normalizeConfig(null, ORIGIN).spotifyClientId).toBe('');
  });

  it('falls back to an unconfigured app when the file is missing', async () => {
    const fetchFn = vi.fn().mockResolvedValue(new Response('not found', { status: 404 }));
    await expect(loadAppConfig(fetchFn, ORIGIN)).resolves.toEqual({
      spotifyClientId: '',
      spotifyRedirectUri: `${ORIGIN}/callback`,
    });
  });

  it('falls back when the request fails', async () => {
    const fetchFn = vi.fn().mockRejectedValue(new TypeError('offline'));
    await expect(loadAppConfig(fetchFn, ORIGIN)).resolves.toMatchObject({ spotifyClientId: '' });
  });

  it('reads the file when it exists', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValue(Response.json({ spotifyClientId: CLIENT_ID, spotifyRedirectUri: '' }));
    await expect(loadAppConfig(fetchFn, ORIGIN)).resolves.toEqual({
      spotifyClientId: CLIENT_ID,
      spotifyRedirectUri: `${ORIGIN}/callback`,
    });
  });
});
