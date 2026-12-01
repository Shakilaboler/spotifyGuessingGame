import { DOCUMENT, DestroyRef, Injectable, inject, signal } from '@angular/core';

import { GameTrack } from '../../core/spotify/spotify-models';
import { AudioSource, ClipPlayer, PlayerStatus } from './clip-player';

/**
 * Demo mode player. Plays a song's 30 second preview through the audio controls on the game
 * screen. Songs with no preview have no sound, so the round uses the cover clue instead.
 */
@Injectable()
export class PreviewClipPlayer implements ClipPlayer {
  private readonly doc = inject(DOCUMENT);
  private audio: HTMLAudioElement = this.doc.createElement('audio');
  private playToken = 0;
  private removeUnlock: (() => void) | null = null;

  readonly status = signal<PlayerStatus>('idle');
  readonly source = signal<AudioSource>('none');
  readonly unavailableReason = signal<string | null>(null);

  constructor() {
    this.audio.preload = 'auto';
    inject(DestroyRef).onDestroy(() => {
      this.stop();
      this.removeUnlock?.();
    });
  }

  prepare(): Promise<void> {
    return Promise.resolve();
  }

  attach(audio: HTMLAudioElement): void {
    this.audio.pause();
    this.audio = audio;
    this.audio.preload = 'auto';
    audio.addEventListener('play', () => {
      if (this.source() === 'preview') this.status.set('playing');
    });
    audio.addEventListener('pause', () => {
      if (this.source() === 'preview' && this.status() === 'playing') this.status.set('paused');
    });
  }

  async play(track: GameTrack): Promise<void> {
    this.stop();
    const token = ++this.playToken;
    if (!track.previewUrl) {
      this.source.set('none');
      return;
    }
    this.source.set('preview');
    this.audio.src = track.previewUrl;
    this.audio.currentTime = 0;
    try {
      await this.audio.play();
      if (token === this.playToken) this.status.set('playing');
    } catch {
      // The browser blocked autoplay (common on phones and when the page was opened directly).
      // Start the song on the next tap or key press anywhere. After that, songs play on their own.
      if (token === this.playToken) {
        this.status.set('blocked');
        this.startOnNextGesture(token);
      }
    }
  }

  private startOnNextGesture(token: number): void {
    this.removeUnlock?.();
    const start = () => {
      this.removeUnlock?.();
      if (token !== this.playToken) return;
      this.audio
        .play()
        .then(() => {
          if (token === this.playToken) this.status.set('playing');
        })
        .catch(() => undefined);
    };
    const options = { capture: true } as const;
    this.doc.addEventListener('pointerdown', start, options);
    this.doc.addEventListener('keydown', start, options);
    this.removeUnlock = () => {
      this.doc.removeEventListener('pointerdown', start, options);
      this.doc.removeEventListener('keydown', start, options);
      this.removeUnlock = null;
    };
  }

  async togglePause(): Promise<void> {
    if (this.source() !== 'preview') return;
    if (this.status() === 'playing') {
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
  }

  stop(): void {
    this.playToken++;
    this.removeUnlock?.();
    this.audio.pause();
    this.status.set('idle');
  }
}
