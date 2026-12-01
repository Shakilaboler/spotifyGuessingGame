import { GameTrack } from '../../core/spotify/spotify-models';
import { RandomSource, shuffle } from '../question-builder';

/**
 * Real songs for demo mode, with 30 second previews and album covers from the free
 * iTunes Search API. No account or key is needed. Clean versions only.
 */
export const PREVIEW_ARTISTS: readonly string[] = [
  'Bruno Mars',
  'Camila Cabello',
  'Lana Del Rey',
  'Travis Scott',
  'J. Cole',
  'Tame Impala',
  'Kendrick Lamar',
  'SZA',
  'Billie Eilish',
  'Dua Lipa',
  'The Weeknd',
  'Harry Styles',
  'Doja Cat',
  'Post Malone',
  'Ariana Grande',
  'Drake',
  'Rihanna',
  'Beyonce',
  'Taylor Swift',
  'Ed Sheeran',
];

/** How many artists one game asks for. More artists means more variety in the choices. */
export const ARTISTS_PER_GAME = 8;
const SONGS_PER_ARTIST = 8;
const TIMEOUT_MS = 8000;

interface ITunesSong {
  trackId: number;
  trackName: string;
  artistName: string;
  collectionName?: string;
  artworkUrl100?: string;
  previewUrl?: string;
  trackTimeMillis?: number;
  kind?: string;
}

export type FetchLike = (
  url: string,
  init?: { signal?: AbortSignal },
) => Promise<{
  ok: boolean;
  json(): Promise<unknown>;
}>;

export function pickArtists(random: RandomSource, count = ARTISTS_PER_GAME): string[] {
  return shuffle(PREVIEW_ARTISTS, random).slice(0, count);
}

export function toGameTrack(song: ITunesSong): GameTrack | null {
  if (song.kind && song.kind !== 'song') return null;
  if (!song.previewUrl || !song.trackName || !song.artistName) return null;
  return {
    id: `itunes-${song.trackId}`,
    uri: `itunes:track:${song.trackId}`,
    name: song.trackName,
    artists: song.artistName,
    albumName: song.collectionName ?? '',
    albumArtUrl: song.artworkUrl100?.replace(/\/100x100bb\./, '/600x600bb.') ?? null,
    previewUrl: song.previewUrl,
    durationMs: song.trackTimeMillis ?? 30_000,
  };
}

/** Loads real preview songs. Returns an empty list if the service cannot be reached. */
export async function fetchPreviewTracks(
  random: RandomSource,
  fetchFn: FetchLike = (url, init) => fetch(url, init),
): Promise<GameTrack[]> {
  const controller = typeof AbortController === 'undefined' ? null : new AbortController();
  const timer = setTimeout(() => controller?.abort(), TIMEOUT_MS);
  try {
    const lists = await Promise.all(
      pickArtists(random).map(async (artist) => {
        const url =
          'https://itunes.apple.com/search?media=music&entity=song&explicit=No&country=US' +
          `&limit=${SONGS_PER_ARTIST}&term=${encodeURIComponent(artist)}`;
        try {
          const response = await fetchFn(url, { signal: controller?.signal });
          if (!response.ok) return [];
          const body = (await response.json()) as { results?: ITunesSong[] };
          return (body.results ?? [])
            .filter((song) => song.artistName?.toLowerCase().includes(artist.toLowerCase()))
            .map(toGameTrack)
            .filter((track): track is GameTrack => track !== null);
        } catch {
          return [];
        }
      }),
    );
    const seen = new Set<string>();
    return lists.flat().filter((track) => {
      const key = `${track.name.toLowerCase().replace(/\s*[([].*$/, '')}|${track.artists.toLowerCase()}`;
      if (seen.has(key)) return false;
      seen.add(key);
      return true;
    });
  } finally {
    clearTimeout(timer);
  }
}
