import { TestBed } from '@angular/core/testing';

import { SpotifyApiService } from '../../core/spotify/spotify-api.service';
import { createMemoryStore } from '../../core/storage/key-value-store';
import { TEST_CONFIG, testProviders } from '../../../testing/test-helpers';
import { GameSettingsService, QUIZ_LENGTH } from '../game-settings.service';
import { GameStore, RANDOM_SOURCE } from '../game.store';
import { CLIP_PLAYER } from '../playback/clip-player';
import { SilentClipPlayer } from '../playback/silent-clip-player';
import { DEMO_TRACKS, DEMO_TRACK_LIST } from './demo-tracks';

describe('demo mode', () => {
  function setup() {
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
});
