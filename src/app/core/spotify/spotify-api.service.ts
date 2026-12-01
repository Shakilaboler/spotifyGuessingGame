import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import { GameTrack, SavedTrack, SearchResponse, SpotifyPage, SpotifyTrack } from './spotify-models';

export const SPOTIFY_API_ROOT = 'https://api.spotify.com/v1';

/** Spotify caps search pages at 10 results for apps in Development Mode. */
const SEARCH_PAGE_SIZE = 10;

/** Turns a raw Spotify track into a game track. Returns null for tracks the game cannot use. */
export function toGameTrack(track: SpotifyTrack | null | undefined): GameTrack | null {
  if (!track?.id || track.is_local || !track.name || track.artists.length === 0) {
    return null;
  }
  const images = [...track.album.images].sort((a, b) => (b.width ?? 0) - (a.width ?? 0));
  return {
    id: track.id,
    uri: track.uri,
    name: track.name,
    artists: track.artists.map((artist) => artist.name).join(', '),
    albumName: track.album.name,
    albumArtUrl: images[0]?.url ?? null,
    previewUrl: track.preview_url ?? null,
    durationMs: track.duration_ms,
  };
}

function compact(tracks: (SpotifyTrack | null | undefined)[]): GameTrack[] {
  return tracks.map(toGameTrack).filter((track): track is GameTrack => track !== null);
}

/**
 * Typed access to the Spotify Web API endpoints the game uses.
 * All of them are still available to Development Mode apps after the February 2026 changes.
 * The bearer token is added by spotifyAuthInterceptor.
 */
@Injectable({ providedIn: 'root' })
export class SpotifyApiService {
  private readonly http = inject(HttpClient);

  /** The player's most played tracks over roughly the last six months. */
  async getTopTracks(limit = 50): Promise<GameTrack[]> {
    const params = new HttpParams().set('limit', limit).set('time_range', 'medium_term');
    const page = await firstValueFrom(
      this.http.get<SpotifyPage<SpotifyTrack>>(`${SPOTIFY_API_ROOT}/me/top/tracks`, { params }),
    );
    return compact(page.items);
  }

  /** Tracks the player saved to Liked Songs. */
  async getSavedTracks(limit = 50): Promise<GameTrack[]> {
    const params = new HttpParams().set('limit', limit);
    const page = await firstValueFrom(
      this.http.get<SpotifyPage<SavedTrack>>(`${SPOTIFY_API_ROOT}/me/tracks`, { params }),
    );
    return compact(page.items.map((item) => item.track));
  }

  /** Tracks by artists in a genre. Reads a few small pages because of the search cap. */
  async searchGenre(genre: string, pages = 3): Promise<GameTrack[]> {
    const requests = Array.from({ length: pages }, (_, index) => {
      const params = new HttpParams()
        .set('q', `genre:"${genre}"`)
        .set('type', 'track')
        .set('limit', SEARCH_PAGE_SIZE)
        .set('offset', index * SEARCH_PAGE_SIZE);
      return firstValueFrom(
        this.http.get<SearchResponse>(`${SPOTIFY_API_ROOT}/search`, { params }),
      );
    });
    const results = await Promise.all(requests);
    return compact(results.flatMap((result) => result.tracks.items));
  }

  /** Starts a track on a Spotify Connect device, such as the in-browser player. */
  async playOnDevice(deviceId: string, trackUri: string, positionMs: number): Promise<void> {
    const params = new HttpParams().set('device_id', deviceId);
    await firstValueFrom(
      this.http.put<unknown>(
        `${SPOTIFY_API_ROOT}/me/player/play`,
        { uris: [trackUri], position_ms: Math.max(0, Math.round(positionMs)) },
        { params },
      ),
    );
  }
}
