import { Provider } from '@angular/core';

import { BROWSER_REDIRECT } from '../app/core/auth/browser-redirect';
import { APP_CONFIG, AppConfig } from '../app/core/config/app-config';
import { GameTrack } from '../app/core/spotify/spotify-models';
import {
  KeyValueStore,
  LOCAL_STORE,
  SESSION_STORE,
  createMemoryStore,
} from '../app/core/storage/key-value-store';

export const TEST_CONFIG: AppConfig = {
  spotifyClientId: 'abcdef0123456789abcdef0123456789',
  spotifyRedirectUri: 'http://127.0.0.1:4200/callback',
};

export interface TestStores {
  local: KeyValueStore;
  session: KeyValueStore;
  redirect: ReturnType<typeof vi.fn>;
}

/** Providers that keep tests away from real storage and real navigation. */
export function testProviders(
  config: AppConfig = TEST_CONFIG,
  stores: TestStores = {
    local: createMemoryStore(),
    session: createMemoryStore(),
    redirect: vi.fn(),
  },
): Provider[] {
  return [
    { provide: APP_CONFIG, useValue: config },
    { provide: LOCAL_STORE, useValue: stores.local },
    { provide: SESSION_STORE, useValue: stores.session },
    { provide: BROWSER_REDIRECT, useValue: stores.redirect },
  ];
}

export function makeTrack(id: string, overrides: Partial<GameTrack> = {}): GameTrack {
  return {
    id,
    uri: `spotify:track:${id}`,
    name: `Song ${id}`,
    artists: `Artist ${id}`,
    albumName: `Album ${id}`,
    albumArtUrl: null,
    previewUrl: null,
    durationMs: 200_000,
    ...overrides,
  };
}

export function makeTracks(count: number): GameTrack[] {
  return Array.from({ length: count }, (_, index) => makeTrack(String(index + 1)));
}

/** A session store that already holds a valid Spotify login. */
export function loggedInSession(): KeyValueStore {
  const session = createMemoryStore();
  session.setItem(
    'whos-who.token',
    JSON.stringify({
      accessToken: 'a',
      refreshToken: 'r',
      expiresAt: Date.now() + 3_600_000,
      scope: '',
    }),
  );
  return session;
}
