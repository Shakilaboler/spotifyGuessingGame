import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { AnswerTrackerService } from '../../game/answer-tracker.service';
import { GameLauncherService } from '../../game/game-launcher.service';
import { LeaderboardService, MAX_NAME_LENGTH } from '../../game/leaderboard.service';

@Component({
  selector: 'app-leaderboard',
  imports: [FormsModule],
  templateUrl: './leaderboard.component.html',
  styleUrl: './leaderboard.component.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LeaderboardComponent {
  private readonly router = inject(Router);
  private readonly answerTrackerService = inject(AnswerTrackerService);
  private readonly launcher = inject(GameLauncherService);
  protected readonly leaderboard = inject(LeaderboardService);

  protected readonly gameOverMessage = 'Game Over!';
  protected readonly correctAnswers = this.answerTrackerService.correctAnswerCount;
  protected readonly maxNameLength = MAX_NAME_LENGTH;
  protected readonly userName = signal('');

  protected onSubmit(): void {
    // One game, one leaderboard entry. Pressing Submit again does not add the score twice.
    if (this.answerTrackerService.saved()) return;
    const rank = this.leaderboard.add(
      this.userName(),
      this.correctAnswers(),
      this.answerTrackerService.mode(),
    );
    if (rank !== null) this.answerTrackerService.saved.set(true);
  }

  protected goToHomePage(): void {
    this.answerTrackerService.resetCorrectAnswers();
    void this.router.navigate(['/home']);
  }

  protected goToGamePlay(): void {
    const route = this.answerTrackerService.playRoute();
    this.answerTrackerService.resetCorrectAnswers();
    if (route) {
      void this.router.navigate([route]);
    } else {
      void this.launcher.play();
    }
  }

  protected clearLeaderboard(): void {
    this.leaderboard.clear();
  }
}
