import {
  AfterViewInit,
  ChangeDetectionStrategy,
  Component,
  ElementRef,
  inject,
  viewChild,
} from '@angular/core';

import { CLIP_PLAYER } from '../../game/playback/clip-player';

/** The audio controls under the album art. Song previews play through them. */
@Component({
  selector: 'app-audio-player',
  templateUrl: './audio-player.component.html',
  styleUrl: './audio-player.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class AudioPlayerComponent implements AfterViewInit {
  protected readonly player = inject(CLIP_PLAYER);
  private readonly audioPlayer = viewChild.required<ElementRef<HTMLAudioElement>>('audioPlayer');

  ngAfterViewInit(): void {
    this.player.attach(this.audioPlayer().nativeElement);
  }

  protected togglePause(): void {
    void this.player.togglePause();
  }
}
