import { TestBed } from '@angular/core/testing';

import { GameTrack } from '../../core/spotify/spotify-models';

import { SpotifyApiService } from '../../core/spotify/spotify-api.service';
import { createMemoryStore } from '../../core/storage/key-value-store';
import { TEST_CONFIG, testProviders } from '../../../testing/test-helpers';
import { GameSettingsService, QUIZ_LENGTH } from '../game-settings.service';
import { GameStore, RANDOM_SOURCE } from '../game.store';
import { CLIP_PLAYER } from '../playback/clip-player';
import { SilentClipPlayer } from '../playback/silent-clip-player';
import { DEMO_PREVIEW_LOADER } from './demo-preview-loader';
import { DEMO_TRACKS, DEMO_TRACK_LIST } from './demo-tracks';

describe('demo mode', () => {
  function setup(loader?: () => Promise<GameTrack[]>) {
    const api = {
      getTopTracks: vi.fn(),
      getSavedTracks: vi.fn(),
      searchGenre: vi.fn(),
    };
    TestBed.configureTestingModule({
      providers: [
        ...testProviders(TEST_CONFIG, {
          local: createMemoryStore(),
          session: createMemoryStore(),
          redirect: vi.fn(),
        }),
        GameStore,
        { provide: SpotifyApiService, useValue: api },
        { provide: CLIP_PLAYER, useClass: SilentClipPlayer },
        { provide: DEMO_TRACKS, useValue: DEMO_TRACK_LIST },
        { provide: RANDOM_SOURCE, useValue: () => 0 },
        ...(loader ? [{ provide: DEMO_PREVIEW_LOADER, useValue: loader }] : []),
      ],
    });
    return {
      store: TestBed.inject(GameStore),
      settings: TestBed.inject(GameSettingsService),
      api,
    };
  }

  it('plays the demo songs without calling Spotify', async () => {
    const { store, api } = setup();
    await store.start();
    expect(store.phase()).toBe('question');
    expect(store.question()?.choices).toHaveLength(4);
    expect(DEMO_TRACK_LIST).toContain(store.question()!.answer);
    expect(api.getTopTracks).not.toHaveBeenCalled();
    expect(api.getSavedTracks).not.toHaveBeenCalled();
    expect(api.searchGenre).not.toHaveBeenCalled();
  });

  it('runs a full 10 song quiz to the end', async () => {
    const { store, settings } = setup();
    settings.update({ mode: 'quiz' });
    await store.start();
    for (let round = 1; round <= QUIZ_LENGTH; round++) {
      store.answer(store.question()!.answer.id);
      store.continue();
    }
    expect(store.phase()).toBe('finished');
    expect(store.finishReason()).toBe('quiz-complete');
    expect(store.score()).toBe(QUIZ_LENGTH);
  });

  it('uses the silent player, so every round shows the cover clue', async () => {
    const player = new SilentClipPlayer();
    await player.prepare();
    await player.play();
    expect(player.source()).toBe('none');
    expect(player.status()).toBe('idle');
    expect(player.unavailableReason()).toBeNull();
  });

  function realSong(n: number): GameTrack {
    return {
      id: `itunes-${n}`,
      uri: `itunes:track:${n}`,
      name: `Real Song ${n}`,
      artists: `Artist ${n}`,
      albumName: 'Album',
      albumArtUrl: null,
      previewUrl: `https://example.test/${n}.m4a`,
      durationMs: 200_000,
    };
  }

  it('plays real songs with previews when they load', async () => {
    const songs = Array.from({ length: 20 }, (_, n) => realSong(n));
    const { store } = setup(() => Promise.resolve(songs));
    await store.start();
    expect(songs).toContain(store.question()!.answer);
    expect(store.question()!.answer.previewUrl).toBeTruthy();
  });

  it('falls back to the made-up songs when previews do not load', async () => {
    const { store } = setup(() => Promise.reject(new Error('offline')));
    await store.start();
    expect(DEMO_TRACK_LIST).toContain(store.question()!.answer);
  });

  it('falls back when too few real songs load for a full game', async () => {
    const { store } = setup(() =>
      Promise.resolve([realSong(1), realSong(2), realSong(3), realSong(4)]),
    );
    await store.start();
    expect(DEMO_TRACK_LIST).toContain(store.question()!.answer);
  });
});
