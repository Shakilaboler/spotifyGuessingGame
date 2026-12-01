import { enableProdMode, provideZoneChangeDetection, importProvidersFrom } from '@angular/core';
import { platformBrowserDynamic } from '@angular/platform-browser-dynamic';


import { environment } from './environments/environment';
import { provideHttpClient, withXhr, withInterceptorsFromDi } from '@angular/common/http';
import { BrowserModule, bootstrapApplication } from '@angular/platform-browser';
import { FormsModule } from '@angular/forms';
import { provideRouter, Routes } from '@angular/router';
import { HomeComponent } from './app/home/home.component';
import { ConfigurationComponent } from './app/home/configuration/configuration.component';
import { GamePlayComponent } from './app/home/game-play/game-play.component';
import { LeaderboardComponent } from './app/home/leaderboard/leaderboard.component';
import { AppComponent } from './app/app.component';

const routes: Routes = [
  { path: "home", component: HomeComponent },
  { path: "configure", component: ConfigurationComponent },
  { path: "play", component: GamePlayComponent },
  { path: "leaderboard", component: LeaderboardComponent },
  { path: "", redirectTo: "/home", pathMatch: "full" },
];



if (environment.production) {
  enableProdMode();
}

bootstrapApplication(AppComponent, {
    providers: [
        importProvidersFrom(BrowserModule, FormsModule),
        provideHttpClient(withXhr(), withInterceptorsFromDi()),
        provideRouter(routes)
    ]
})
  .catch(err => console.error(err));
