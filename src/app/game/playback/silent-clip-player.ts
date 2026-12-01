import { Injectable, signal } from '@angular/core';

import { AudioSource, ClipPlayer, PlayerStatus } from './clip-player';

/** A player with no sound. Demo mode uses it, so every round uses the cover art clue. */
@Injectable()
export class SilentClipPlayer implements ClipPlayer {
  readonly status = signal<PlayerStatus>('idle');
  readonly source = signal<AudioSource>('none');
  readonly unavailableReason = signal<string | null>(null);

  prepare(): Promise<void> {
    return Promise.resolve();
  }

  unlock(): void {
    // Nothing to unlock without sound.
  }

  play(): Promise<void> {
    this.status.set('idle');
    return Promise.resolve();
  }

  togglePause(): Promise<void> {
    return Promise.resolve();
  }

  stop(): void {
    this.status.set('idle');
  }
}
