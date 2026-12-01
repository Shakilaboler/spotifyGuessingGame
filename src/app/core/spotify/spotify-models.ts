// The parts of Spotify Web API responses that the game reads.

export interface SpotifyImage {
  url: string;
  width: number | null;
  height: number | null;
}

export interface SpotifyArtist {
  id: string;
  name: string;
}

export interface SpotifyTrack {
  id: string | null;
  uri: string;
  name: string;
  duration_ms: number;
  is_local?: boolean;
  preview_url?: string | null;
  artists: SpotifyArtist[];
  album: { name: string; images: SpotifyImage[] };
}

export interface SpotifyPage<T> {
  items: T[];
  total: number;
  next: string | null;
}

export interface SavedTrack {
  added_at: string;
  track: SpotifyTrack | null;
}

export interface SearchResponse {
  tracks: SpotifyPage<SpotifyTrack | null>;
}

/** A track reduced to what one round of the game needs. */
export interface GameTrack {
  id: string;
  uri: string;
  name: string;
  artists: string;
  albumName: string;
  albumArtUrl: string | null;
  previewUrl: string | null;
  durationMs: number;
}
