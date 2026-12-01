import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { DEMO_TRACKS, DEMO_TRACK_LIST } from './game/demo/demo-tracks';

export const routes: Routes = [
  {
    path: '',
    title: "Who's Who: Spotify Guessing Game",
    loadComponent: () => import('./pages/home/home-page').then((m) => m.HomePage),
  },
  {
    path: 'callback',
    title: "Logging in | Who's Who",
    loadComponent: () => import('./pages/callback/callback-page').then((m) => m.CallbackPage),
  },
  {
    path: 'settings',
    title: "Settings | Who's Who",
    loadComponent: () => import('./pages/settings/settings-page').then((m) => m.SettingsPage),
  },
  {
    path: 'play',
    title: "Play | Who's Who",
    canActivate: [authGuard],
    loadComponent: () => import('./pages/play/play-page').then((m) => m.PlayPage),
  },
  {
    // Demo mode: made-up songs and picture clues. No Spotify account needed.
    path: 'demo',
    title: "Demo | Who's Who",
    providers: [{ provide: DEMO_TRACKS, useValue: DEMO_TRACK_LIST }],
    loadComponent: () => import('./pages/play/play-page').then((m) => m.PlayPage),
  },
  {
    path: 'leaderboard',
    title: "Leaderboard | Who's Who",
    loadComponent: () =>
      import('./pages/leaderboard/leaderboard-page').then((m) => m.LeaderboardPage),
  },
  { path: '**', redirectTo: '' },
];
