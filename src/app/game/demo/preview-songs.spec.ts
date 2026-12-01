import { PREVIEW_ARTISTS, fetchPreviewTracks, pickArtists, toGameTrack } from './preview-songs';

function song(id: number, name: string, artist: string, preview = true) {
  return {
    kind: 'song',
    trackId: id,
    trackName: name,
    artistName: artist,
    collectionName: 'Album',
    artworkUrl100: `https://example.test/${id}/100x100bb.jpg`,
    previewUrl: preview ? `https://example.test/${id}.m4a` : undefined,
    trackTimeMillis: 200_000,
  };
}

describe('preview songs', () => {
  it('turns a search result into a game song with a large cover', () => {
    const track = toGameTrack(song(7, 'Song', 'Bruno Mars'))!;
    expect(track.id).toBe('itunes-7');
    expect(track.previewUrl).toBe('https://example.test/7.m4a');
    expect(track.albumArtUrl).toBe('https://example.test/7/600x600bb.jpg');
  });

  it('skips songs with no preview', () => {
    expect(toGameTrack(song(8, 'Quiet', 'SZA', false))).toBeNull();
  });

  it('picks different artists each game', () => {
    const picked = pickArtists(() => 0.5);
    expect(new Set(picked).size).toBe(picked.length);
    picked.forEach((artist) => expect(PREVIEW_ARTISTS).toContain(artist));
  });

  it('keeps only songs by the searched artist, once each, with clean results asked for', async () => {
    const urls: string[] = [];
    const fetchFn = vi.fn(async (url: string) => {
      urls.push(url);
      const term = decodeURIComponent(new URL(url).searchParams.get('term')!);
      return {
        ok: true,
        json: async () => ({
          results: [
            song(urls.length * 10 + 1, 'Hit', term),
            song(urls.length * 10 + 2, 'Hit (Live)', term),
            song(urls.length * 10 + 3, 'Cover', 'Someone Else'),
          ],
        }),
      };
    });
    const tracks = await fetchPreviewTracks(() => 0, fetchFn);
    expect(urls.every((url) => url.includes('explicit=No'))).toBe(true);
    expect(tracks.length).toBe(urls.length);
    expect(tracks.every((track) => track.name === 'Hit')).toBe(true);
  });

  it('returns no songs when the service cannot be reached', async () => {
    const tracks = await fetchPreviewTracks(
      () => 0,
      () => Promise.reject(new Error('offline')),
    );
    expect(tracks).toEqual([]);
  });
});
