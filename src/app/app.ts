import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';

@Component({
  selector: 'app-root',
  imports: [RouterOutlet],
  templateUrl: './app.html',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
// The root component only hosts the router outlet, as in the original app.
// eslint-disable-next-line @typescript-eslint/no-extraneous-class
export class App {}
