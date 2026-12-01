# Who's Who: Spotify Guessing Game

Hear a few seconds of a song. Pick the right title from four choices. Score points in a quiz, or go
endless until your first miss.

Built with Angular and TypeScript on top of the Spotify Web API.

Author: Shakila Boler

**Play the demo:** <https://shakilaboler.github.io/spotifyGuessingGame/>. Demo mode needs no login.
It uses 16 made-up songs with original cover art and no music. The blurred cover is the clue.

![Question screen with a blurred album cover, a timer and four song choices](docs/screenshots/play-question.png)

## Features

- Log in with Spotify using Authorization Code with PKCE. No secret ever lives in the browser.
- Songs come from your top tracks, your Liked Songs or a genre you pick.
- Quiz mode with 5, 10 or 15 songs, or endless mode that ends at the first wrong answer.
- Three difficulty levels: 30, 20 or 10 seconds per song.
- Sound from a Spotify preview when one exists, or from Spotify in the page with Premium on a desktop
  browser. When neither is possible, the round becomes an album art clue that sharpens as time runs
  out.
- Demo mode at `/demo` plays the full game loop with made-up songs and picture clues. No Spotify
  account needed. All demo titles, artists and covers are fictional and original. There is no audio.
- Settings and a top 10 leaderboard saved on your device.
- Works on phones, tablets and desktops. Usable with a keyboard and a screen reader.

## Version 2 upgrade

Version 1 was a two-person course project from 2024 (team: Shakila Boler and
[@RyanT524](https://github.com/RyanT524), starter template from GitHub Classroom). It no longer
worked. Version 2 rebuilds it on current tools and fixes every problem found in a full code review.

### Why version 1 stopped working

- It got tokens from a course server that is not part of this project and that no student controls.
- It depended on `browse/featured-playlists` and `artists/{id}/top-tracks`. Spotify removed both for
  apps in Development Mode. New apps also get no `preview_url`, so the old player had nothing to
  play.

### Security

- **New login.** Authorization Code with PKCE (RFC 7636) replaces the course token server. The app
  only knows a public Client ID. There is no client secret anywhere.
- **No hardcoded credentials.** Version 1 had a hardcoded Spotify access token string in
  `src/services/api.ts`. Spotify access tokens expire after one hour, so it cannot be used today. It
  is gone from the code.
- **Config from the environment.** The Client ID comes from `.env` or environment variables at
  build time and is written to a git-ignored `public/app-config.json`. See `.env.example`.
- **Safer token handling.** Tokens live in `sessionStorage` for the current tab only. The login
  `state` value is checked to block forged callbacks. The PKCE verifier is single use. The one-time
  code is removed from the address bar.
- **Least privilege.** The bearer token is only sent to `api.spotify.com`. Tokens and full API
  responses are no longer written to the browser console.
- **Dependencies.** `npm audit` went from 83 known vulnerabilities (7 critical, 41 high) to 0.

### Bugs fixed

- The game always ran in endless mode. It never read the mode from the settings page. The quiz
  length was fixed at 5 songs even though the settings page promised 10.
- Game settings were lost on reload. They now persist, as the requirements asked.
- Every call fetched a new token. A bug in `getSpotifyToken` threw away the saved one.
- The countdown started from 0 and the screen showed a value from a second, separate timer.
- Each question started several overlapping countdown timers. Only the last one was ever stopped.
- Wrong answers came from random playlists and could match the right answer. Choices are now four
  different songs from one pool, with repeats of the same song removed.
- Songs could repeat within a game. Each answer is now used once.
- The same score could be saved to the leaderboard again and again by pressing Submit.
- A broken leaderboard entry in `localStorage` crashed the page. Storage is now validated.
- The background was an image copied from a store listing. It was replaced with a CSS background.

### Upgrades

- **Angular 14 to Angular 22**, one major version at a time with `ng update` and its migrations.
  Each step is its own commit in the history.
- **Standalone components** with lazy loaded routes. `NgModule` is gone.
- **Signals and zoneless change detection.** `zone.js` is no longer needed.
- **New control flow** (`@if`, `@for`, `@switch`) in every template.
- **Strict TypeScript** with `strict`, `noUncheckedIndexedAccess` and strict template checks. No
  `any` in the app code.
- **Clean structure:** `core` (auth, config, Spotify API, storage), `game` (rules, settings,
  leaderboard, playback) and `pages` (one folder per route).
- **Removed** `lodash`, `whatwg-fetch`, `zone.js`, polyfills and Karma.

### User experience and accessibility

- Responsive layout from 320 px phones up to desktop.
- Loading, error and empty states on every screen, with messages that say what to do next. For
  example, a 403 explains Spotify's Development Mode user list.
- Skip link, real form labels, fieldsets with legends, visible focus outlines and focus moved to the
  new heading after each step.
- The timer is an accessible progress bar. Results are announced with a live region.
- Colors meet WCAG AA contrast. Animations respect `prefers-reduced-motion`.

### Quality

- 65 unit tests with Vitest through the Angular CLI, covering PKCE (with the RFC 7636 test vector),
  login and token refresh, the API client and its interceptor, game rules, settings, leaderboard and
  pages.
- ESLint with `angular-eslint`, including template accessibility rules. Prettier for formatting.
- GitHub Actions runs lint, format check, build and tests on every push and pull request.

## Screenshots

| Start                                      | Answer                                                 | Phone                                                    |
| ------------------------------------------ | ------------------------------------------------------ | -------------------------------------------------------- |
| ![Start screen](docs/screenshots/home.png) | ![Answer feedback](docs/screenshots/play-answered.png) | ![Question on a phone](docs/screenshots/play-mobile.png) |

| Settings                                   | Game over                                    | Leaderboard                                      |
| ------------------------------------------ | -------------------------------------------- | ------------------------------------------------ |
| ![Settings](docs/screenshots/settings.png) | ![Game over](docs/screenshots/game-over.png) | ![Leaderboard](docs/screenshots/leaderboard.png) |

Screenshots use demo songs and generated album art, not real Spotify data.

## Setup

You need Node.js 22.22.3 or later (Node 24 recommended) and a Spotify account.

1. Create an app in the [Spotify Developer Dashboard](https://developer.spotify.com/dashboard).
2. In the app settings, add this Redirect URI: `http://127.0.0.1:4200/callback`.
   Spotify requires `127.0.0.1` instead of `localhost` for local addresses.
3. Select **Web API** and **Web Playback SDK** for the app.
4. Apps in Development Mode only work for accounts you add under **User Management**. Add your own
   account and anyone who will play.
5. Copy the example config and add your Client ID:

   ```bash
   cp .env.example .env
   # then edit .env and set SPOTIFY_CLIENT_ID
   ```

   Never add a client secret. PKCE does not use one.

6. Install packages:

   ```bash
   npm ci
   ```

## Run

```bash
npm start
```

Open <http://127.0.0.1:4200>. Without a Client ID the app still runs and shows the setup steps.

## Test

```bash
npm test          # unit tests, headless, runs once
npm run lint      # ESLint
npm run format:check
npm run build     # production build in dist/whos-who
```

## Deploy

The workflow `.github/workflows/pages.yml` publishes every push to `main` to GitHub Pages at
<https://shakilaboler.github.io/spotifyGuessingGame/>. It builds with the matching base href and
adds a `404.html` copy of the app so direct links work. Demo mode needs no setup. To turn on Spotify
login there, set the repository variable `SPOTIFY_CLIENT_ID` and add
`https://shakilaboler.github.io/spotifyGuessingGame/callback/` as a Redirect URI in the Spotify
dashboard.

The build is a static site in `dist/whos-who/browser`. Any static host works. Two things to set:

- Set `SPOTIFY_CLIENT_ID` and `SPOTIFY_REDIRECT_URI` in the host's build environment, and add the
  same Redirect URI in the Spotify dashboard.
- Send unknown paths to `index.html` so `/callback` and other routes load the app.

## Project structure

```text
src/app/
  core/
    auth/       PKCE helpers, login service, auth interceptor, route guard
    config/     runtime config loading and validation
    spotify/    typed Spotify Web API client and error messages
    storage/    safe wrappers around localStorage and sessionStorage
  game/
    demo/       made-up demo songs (covers live in public/demo-art)
    playback/   preview audio, Web Playback SDK, the album art fallback and the silent demo player
    game.store.ts            game rules and state
    question-builder.ts      picks answers and wrong choices
    game-settings.service.ts saved settings
    leaderboard.service.ts   saved top 10 scores
  pages/        home, callback, settings, play, leaderboard
scripts/generate-config.mjs  writes public/app-config.json from the environment
docs/REQUIREMENTS.md         the original course brief
```

## Limits

- Spotify only lets accounts on the app's Development Mode user list log in, up to five users. A
  public launch needs Spotify's extended quota approval.
- In-page playback needs Spotify Premium and a desktop browser. Phones fall back to previews or the
  album art clue.

## License

MIT. Spotify is a trademark of Spotify AB. This project is not affiliated with Spotify.
