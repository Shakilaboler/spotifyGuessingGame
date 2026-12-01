// leaderboard.component.ts

import { Component, OnInit, ChangeDetectionStrategy, inject } from "@angular/core";
import { Router } from "@angular/router";
import { AnswerTrackerService } from "src/services/answer-tracker.service";
import { FormsModule } from "@angular/forms";

interface RouterState {
  score: number;
}

@Component({
    selector: "app-leaderboard",
    templateUrl: "./leaderboard.component.html",
    styleUrls: ["./leaderboard.component.css"],
    changeDetection: ChangeDetectionStrategy.Eager,
    imports: [FormsModule]
})
export class LeaderboardComponent implements OnInit {
  private router = inject(Router);
  private answerTrackerService = inject(AnswerTrackerService);

  gameOverMessage: string;
  correctAnswers: number;
  userName: string;
  leaderboard: { name: string; score: number }[] = [];

  constructor() {
    this.gameOverMessage = "Game Over!";
    this.correctAnswers = 0;
    this.userName = "";
  }

  ngOnInit(): void {
    const navigation = this.router.getCurrentNavigation();
    const state = navigation?.extras.state as RouterState;
    this.correctAnswers = state ? state.score : 0;

    this.correctAnswers = this.answerTrackerService.getCorrectAnswerCount();

    this.loadLeaderboard();
  }

  onSubmit(): void {
    this.addToLeaderboard();

    this.saveLeaderboard();
  }

  private loadLeaderboard() {
    const savedLeaderboard = localStorage.getItem("leaderboard");

    if (savedLeaderboard) {
      this.leaderboard = JSON.parse(savedLeaderboard);
    }
  }

  private saveLeaderboard() {
    localStorage.setItem("leaderboard", JSON.stringify(this.leaderboard));
  }

  goToHomePage() {
    this.answerTrackerService.resetCorrectAnswers();
    this.router.navigate(["/home"]);
  }

  goToGamePlay() {
    this.answerTrackerService.resetCorrectAnswers();
    this.router.navigate(["/play"]);
  }

  clearLeaderboard() {
    this.leaderboard = [];

    this.saveLeaderboard();
  }

  addToLeaderboard(): void {
    if (this.userName.trim() === "") {
      return;
    }

    this.leaderboard.push({ name: this.userName, score: this.correctAnswers });

    this.leaderboard.sort((a, b) => b.score - a.score);
  }
}
