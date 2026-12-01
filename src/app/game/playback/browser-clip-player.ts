import { DestroyRef, DOCUMENT, Injectable, inject, signal } from '@angular/core';

import { SpotifyAuthService } from '../../core/auth/spotify-auth.service';
import { SpotifyApiService } from '../../core/spotify/spotify-api.service';
import { GameTrack } from '../../core/spotify/spotify-models';
import { AudioSource, ClipPlayer, PlayerStatus } from './clip-player';
import { WebPlaybackPlayer, connectWebPlayer } from './spotify-web-player';

/** Start the clip partway in, where songs are more recognizable than the intro. */
export function clipStartMs(durationMs: number): number {
  return Math.min(30_000, Math.floor(durationMs * 0.3));
}

/**
 * Plays clips with a preview file when Spotify provides one.
 * Otherwise it uses the Web Playback SDK. If neither works, the round uses the album art clue.
 */
@Injectable()
export class BrowserClipPlayer implements ClipPlayer {
  private readonly auth = inject(SpotifyAuthService);
  private readonly api = inject(SpotifyApiService);
  private readonly doc = inject(DOCUMENT);

  private audio: HTMLAudioElement = this.doc.createElement('audio');
  private web: { player: WebPlaybackPlayer; deviceId: string } | null = null;
  private preparing: Promise<void> | null = null;
  private playToken = 0;

  readonly status = signal<PlayerStatus>('idle');
  readonly source = signal<AudioSource>('none');
  readonly unavailableReason = signal<string | null>(null);

  constructor() {
    this.audio.preload = 'auto';
    inject(DestroyRef).onDestroy(() => {
      this.stop();
      this.web?.player.disconnect();
    });
  }

  prepare(): Promise<void> {
    if (!this.auth.scopes().has('streaming')) {
      this.unavailableReason.set('In-page playback was not allowed at login.');
      return Promise.resolve();
    }
    this.preparing ??= connectWebPlayer(() => this.auth.getAccessToken(), this.doc)
      .then((connected) => {
        this.web = connected;
        this.unavailableReason.set(null);
      })
      .catch((error: unknown) => {
        this.unavailableReason.set(
          error instanceof Error ? error.message : 'Spotify playback is not available.',
        );
      });
    return this.preparing;
  }

  attach(audio: HTMLAudioElement): void {
    this.audio.pause();
    this.audio = audio;
    this.audio.preload = 'auto';
    // The player can also play and pause with the audio controls themselves.
    audio.addEventListener('play', () => {
      if (this.source() === 'preview') this.status.set('playing');
    });
    audio.addEventListener('pause', () => {
      if (this.source() === 'preview' && this.status() === 'playing') this.status.set('paused');
    });
  }

  async play(track: GameTrack, _seconds: number): Promise<void> {
    this.stop();
    const token = ++this.playToken;

    if (track.previewUrl) {
      this.source.set('preview');
      this.audio.src = track.previewUrl;
      this.audio.currentTime = 0;
      try {
        await this.audio.play();
        if (token === this.playToken) this.status.set('playing');
      } catch {
        // Autoplay was blocked. The player can press Play.
        if (token === this.playToken) this.status.set('blocked');
      }
      return;
    }

    if (this.web) {
      this.source.set('spotify');
      try {
        await this.api.playOnDevice(this.web.deviceId, track.uri, clipStartMs(track.durationMs));
        if (token === this.playToken) this.status.set('playing');
      } catch {
        if (token === this.playToken) {
          this.source.set('none');
          this.status.set('idle');
        }
      }
      return;
    }

    this.source.set('none');
    this.status.set('idle');
  }

  async togglePause(): Promise<void> {
    const status = this.status();
    if (this.source() === 'preview') {
      if (status === 'playing') {
        this.audio.pause();
        this.status.set('paused');
      } else {
        try {
          await this.audio.play();
          this.status.set('playing');
        } catch {
          this.status.set('blocked');
        }
      }
    } else if (this.source() === 'spotify' && this.web) {
      if (status === 'playing') {
        await this.web.player.pause();
        this.status.set('paused');
      } else {
        await this.web.player.resume();
        this.status.set('playing');
      }
    }
  }

  stop(): void {
    this.playToken++;
    this.audio.pause();
    if (this.source() === 'spotify') {
      void this.web?.player.pause().catch(() => undefined);
    }
    this.status.set('idle');
  }
}
