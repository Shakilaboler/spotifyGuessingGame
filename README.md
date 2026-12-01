# Who's Who? Spotify Guessing Game!

Hear a song, pick the right title from four choices, and see how long your streak lasts. Play
Infinite Mode until your first wrong answer, or Quiz Mode with a set of 10 songs.

Built with Angular and TypeScript on top of the Spotify Web API.

Author: Shakila Boler

![The game screen with the album art hidden behind a question mark, the countdown and four song choices](docs/screenshots/play-question.png)

## Features

- The original look: the album cover collage background, the Wagoon title on the home page, the
  white game card with the "?" cover, the countdown and the green answer buttons, and the blinking
  ArcadeClassic "Game Over!" on the leaderboard.
- Game Configuration page with Infinite Mode or Quiz Mode (10 songs) and three difficulty levels:
  30, 20 or 10 seconds of playback.
- After each answer, "Correct!" or "Incorrect!" shows with the real album art for 5 seconds, then
  the next song starts.
- Game over screen with the number of correct answers, a name field and a leaderboard saved on your
  device.
- Log in with Spotify using Authorization Code with PKCE. No secret ever lives in the browser.
- Demo mode at `/demo` plays the full game with real 30 second song previews and album covers from
  the free iTunes Search API (clean versions only). No Spotify account needed. If the previews cannot
  load, it plays 16 made-up songs with original cover art instead, and the "?" over the cover slowly
  fades as the countdown runs, so the cover becomes the clue.

## Version 2 upgrade

Version 1 was a two-person course project (team: Shakila Boler and
[@RyanT524](https://github.com/RyanT524), starter template from GitHub Classroom). It no longer
worked. Version 2 rebuilds it on current tools and fixes the problems found in a full code review.

### The original design was kept

The upgrade changed the code under the hood, not the game. The screens, layout, background image,
colors, fonts, wording and flow are the ones from version 1: the home page, Game Configuration, Game
Play (with the audio player and timer) and the leaderboard. The templates and styles were ported
from version 1 nearly line for line. The only visual changes are listed here:

- On phones, the game card no longer runs off the right edge of the screen. Desktop is unchanged.
- For songs with no sound, the "?" cover fades as time runs out so there is a
  clue.
- Logged in Spotify players see one more menu on Game Configuration, "Songs From", because Spotify
  removed the featured playlists the original game used. When Spotify login is set up but you are
  not logged in, the home page also shows a "Play Demo" button next to "Play Game".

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

- The game always ran in Infinite Mode. It never read the mode from the configuration page. The quiz
  was 5 songs even though the configuration page promised 10. It is now 10.
- The game configuration was lost on reload. It now persists, as the requirements asked.
- Every call fetched a new token. A bug in `getSpotifyToken` threw away the saved one.
- When the countdown reached 0 it jumped back to the starting number. It now stays at 0 and the
  music stops. As before, you can still answer.
- Each question started extra countdown timers that were never stopped. There is now exactly one
  countdown per song.
- Clicking more answers during the 5 second reveal counted extra points and queued extra songs. Only
  the first answer for each song counts now.
- Wrong answers came from random playlists and could match the right answer. Choices are now four
  different songs from one pool, with repeats of the same song removed.
- Songs could repeat within a game. Each answer is now used once.
- The same score could be saved to the leaderboard again and again by pressing Submit.
- A broken leaderboard entry in `localStorage` crashed the page. Storage is now validated.

### Upgrades

- **Angular 14 to Angular 22**, one major version at a time with `ng update` and its migrations.
  Each step is its own commit in the history.
- **Standalone components** with lazy loaded routes. `NgModule` is gone.
- **Signals and zoneless change detection.** `zone.js` is no longer needed.
- **New control flow** (`@if`, `@for`) in every template.
- **Strict TypeScript** with `strict`, `noUncheckedIndexedAccess` and strict template checks. No
  `any` in the app code.
- **Clean structure.** The components keep their version 1 names and folders under `src/app/home`.
  Login, Spotify API, storage and game rules moved into `core` and `game`.
- **Removed** `lodash`, `whatwg-fetch`, `zone.js`, polyfills and Karma.

### Quality

- 83 unit tests with Vitest through the Angular CLI, covering PKCE (with the RFC 7636 test vector),
  login and token refresh, the API client and its interceptor, game rules, configuration,
  leaderboard and every screen.
- ESLint with `angular-eslint`, including template accessibility rules. Prettier for formatting.
- GitHub Actions runs lint, format check, build and tests on every push and pull request.

## Screenshots

| Home                               | Game Configuration                                    | Leaderboard                                      |
| ---------------------------------- | ----------------------------------------------------- | ------------------------------------------------ |
| ![Home](docs/screenshots/home.png) | ![Game Configuration](docs/screenshots/configure.png) | ![Leaderboard](docs/screenshots/leaderboard.png) |

| Game Play                                        | Correct answer                                        | Phone                                                     |
| ------------------------------------------------ | ----------------------------------------------------- | --------------------------------------------------------- |
| ![Game Play](docs/screenshots/play-question.png) | ![Correct answer](docs/screenshots/play-answered.png) | ![Game Play on a phone](docs/screenshots/play-mobile.png) |

Screenshots use the demo songs and their made-up cover art, not real Spotify data.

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

Open <http://127.0.0.1:4200>. Without a Client ID, Play Game starts the demo.

## Test

```bash
npm test          # unit tests, headless, runs once
npm run lint      # ESLint
npm run format:check
npm run build     # production build in dist/whos-who
```

## Deploy

The build is a static site in `dist/whos-who/browser`. Any static host works. Two things to set:

- Set `SPOTIFY_CLIENT_ID` and `SPOTIFY_REDIRECT_URI` in the host's build environment, and add the
  same Redirect URI in the Spotify dashboard. Without them the site plays the demo.
- Send unknown paths to `index.html` so `/callback` and the other routes load the app.

The workflow `.github/workflows/pages.yml` can publish `main` to GitHub Pages. It builds with the
matching base href and adds page copies so direct links work.

## Project structure

```text
src/app/
  home/                    home page (title, Play Game, Game Configuration)
    configuration/         Game Configuration page
    game-play/             Game Play page
    audio-player/          the audio controls under the album art
    timer/                 the countdown
    leaderboard/           Game Over and the leaderboard
  callback/                finishes the Spotify login
  core/
    auth/                  PKCE helpers, login service, auth interceptor, route guard
    config/                runtime config loading and validation
    spotify/               typed Spotify Web API client and error messages
    storage/               safe wrappers around localStorage and sessionStorage
  game/
    demo/                  demo song previews, plus made-up backup songs (covers in public/demo-art)
    playback/              preview audio, Web Playback SDK and the demo preview player
    game.store.ts          game rules and state
    question-builder.ts    picks answers and wrong choices
src/assets/background.jpg  the original background image
scripts/generate-config.mjs  writes public/app-config.json from the environment
docs/REQUIREMENTS.md         the original course brief
```

## Limits

- Spotify only lets accounts on the app's Development Mode user list log in, up to five users. A
  public launch needs Spotify's extended quota approval.
- In-page playback needs Spotify Premium and a desktop browser. Other players hear a preview when
  Spotify has one, or play with the "?" cover clue.

## License

MIT. Spotify is a trademark of Spotify AB. This project is not affiliated with Spotify.
