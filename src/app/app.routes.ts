import { Routes } from '@angular/router';

import { authGuard } from './core/auth/auth.guard';
import { DEMO_PREVIEW_LOADER } from './game/demo/demo-preview-loader';
import { fetchPreviewTracks } from './game/demo/preview-songs';
import { DEMO_TRACKS, DEMO_TRACK_LIST } from './game/demo/demo-tracks';

export const routes: Routes = [
  { path: '', redirectTo: '/home', pathMatch: 'full' },
  {
    path: 'home',
    title: "Who's Who? Spotify Guessing Game!",
    loadComponent: () => import('./home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'configure',
    title: "Game Configuration | Who's Who",
    loadComponent: () =>
      import('./home/configuration/configuration.component').then((m) => m.ConfigurationComponent),
  },
  // The Version 2 address for the configuration page.
  { path: 'settings', redirectTo: '/configure' },
  {
    path: 'play',
    title: "Game Play | Who's Who",
    canActivate: [authGuard],
    loadComponent: () =>
      import('./home/game-play/game-play.component').then((m) => m.GamePlayComponent),
  },
  {
    // Demo mode: the same game with real 30 second song previews. No Spotify account needed.
    // If the previews cannot load, it plays made-up songs with the cover clue.
    path: 'demo',
    title: "Game Play (demo) | Who's Who",
    providers: [
      { provide: DEMO_TRACKS, useValue: DEMO_TRACK_LIST },
      { provide: DEMO_PREVIEW_LOADER, useValue: fetchPreviewTracks },
    ],
    loadComponent: () =>
      import('./home/game-play/game-play.component').then((m) => m.GamePlayComponent),
  },
  {
    path: 'leaderboard',
    title: "Leaderboard | Who's Who",
    loadComponent: () =>
      import('./home/leaderboard/leaderboard.component').then((m) => m.LeaderboardComponent),
  },
  {
    path: 'callback',
    title: "Logging in | Who's Who",
    loadComponent: () => import('./callback/callback.component').then((m) => m.CallbackComponent),
  },
  { path: '**', redirectTo: '/home' },
];
