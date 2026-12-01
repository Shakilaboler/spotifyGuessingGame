import { InjectionToken, Signal } from '@angular/core';

import { GameTrack } from '../../core/spotify/spotify-models';

/**
 * Where the sound comes from for the current round.
 * - preview: a 30 second preview file from Spotify (rare for new apps since late 2024)
 * - spotify: the Spotify Web Playback SDK in this tab (needs Spotify Premium and a desktop browser)
 * - none: no audio is possible, so the round uses the album art clue instead
 */
export type AudioSource = 'preview' | 'spotify' | 'none';

export type PlayerStatus = 'idle' | 'playing' | 'paused' | 'blocked';

export interface ClipPlayer {
  readonly status: Signal<PlayerStatus>;
  readonly source: Signal<AudioSource>;
  /** Why in-browser Spotify playback is not available, if it is not. */
  readonly unavailableReason: Signal<string | null>;
  /** Loads and connects the in-browser player. Safe to call more than once. */
  prepare(): Promise<void>;
  /** Plays preview clips through this element, the audio controls on the game screen. */
  attach(audio: HTMLAudioElement): void;
  play(track: GameTrack, seconds: number): Promise<void>;
  togglePause(): Promise<void>;
  stop(): void;
}

export const CLIP_PLAYER = new InjectionToken<ClipPlayer>('CLIP_PLAYER');
