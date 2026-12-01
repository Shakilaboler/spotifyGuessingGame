import { ChangeDetectionStrategy, Component, inject } from '@angular/core';

import { GameStore } from '../../game/game.store';

/**
 * The song countdown, shown in the circle on the game screen.
 * The counting itself lives in GameStore, so there is only ever one timer per song.
 */
@Component({
  selector: 'app-timer',
  templateUrl: './timer.component.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class TimerComponent {
  readonly timeRemaining = inject(GameStore).timeLeft;
}
