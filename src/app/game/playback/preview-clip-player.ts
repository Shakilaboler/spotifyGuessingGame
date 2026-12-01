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

  readonly status = signal<PlayerStatus>('idle');
  readonly source = signal<AudioSource>('none');
  readonly unavailableReason = signal<string | null>(null);

  constructor() {
    this.audio.preload = 'auto';
    inject(DestroyRef).onDestroy(() => this.stop());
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
      // Autoplay was blocked. The player can press Play on the audio controls.
      if (token === this.playToken) this.status.set('blocked');
    }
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
    this.audio.pause();
    this.status.set('idle');
  }
}
