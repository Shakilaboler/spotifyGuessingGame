import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { SpotifyApiService } from '../core/spotify/spotify-api.service';
import { GameTrack } from '../core/spotify/spotify-models';
import { createMemoryStore } from '../core/storage/key-value-store';
import { TEST_CONFIG, makeTracks, testProviders } from '../../testing/test-helpers';
import { GameStore, RANDOM_SOURCE } from './game.store';
import { GameSettingsService } from './game-settings.service';
import { AudioSource, CLIP_PLAYER, ClipPlayer, PlayerStatus } from './playback/clip-player';

function fakePlayer() {
  return {
    status: signal<PlayerStatus>('idle'),
    source: signal<AudioSource>('none'),
    unavailableReason: signal<string | null>(null),
    prepare: vi.fn().mockResolvedValue(undefined),
    unlock: vi.fn(),
    play: vi.fn().mockResolvedValue(undefined),
    togglePause: vi.fn().mockResolvedValue(undefined),
    stop: vi.fn(),
  } satisfies ClipPlayer;
}

describe('GameStore', () => {
  let api: {
    getTopTracks: ReturnType<typeof vi.fn>;
    getSavedTracks: ReturnType<typeof vi.fn>;
    searchGenre: ReturnType<typeof vi.fn>;
  };
  let player: ReturnType<typeof fakePlayer>;

  function setup(tracks: GameTrack[] = makeTracks(8)) {
    api = {
      getTopTracks: vi.fn().mockResolvedValue(tracks),
      getSavedTracks: vi.fn().mockResolvedValue(tracks),
      searchGenre: vi.fn().mockResolvedValue(tracks),
    };
    player = fakePlayer();
    TestBed.configureTestingModule({
      providers: [
        ...testProviders(TEST_CONFIG, {
          local: createMemoryStore(),
          session: createMemoryStore(),
          redirect: vi.fn(),
        }),
        GameStore,
        { provide: SpotifyApiService, useValue: api },
        { provide: CLIP_PLAYER, useValue: player },
        { provide: RANDOM_SOURCE, useValue: () => 0 },
      ],
    });
    return {
      store: TestBed.inject(GameStore),
      settings: TestBed.inject(GameSettingsService),
    };
  }

  const answerCorrectly = (store: GameStore) => store.answer(store.question()!.answer.id);
  const answerWrong = (store: GameStore) =>
    store.answer(store.question()!.choices.find((c) => c.id !== store.question()!.answer.id)!.id);

  afterEach(() => vi.useRealTimers());

  it('loads tracks and asks the first question', async () => {
    const { store } = setup();
    await store.start();
    expect(api.getTopTracks).toHaveBeenCalled();
    expect(store.phase()).toBe('question');
    expect(store.round()).toBe(1);
    expect(store.question()?.choices).toHaveLength(4);
    expect(player.play).toHaveBeenCalledWith(store.question()!.answer, 30);
  });

  it('uses the track source from settings', async () => {
    const { store, settings } = setup();
    settings.update({ source: 'genre', genre: 'jazz' });
    await store.start();
    expect(api.searchGenre).toHaveBeenCalledWith('jazz');
  });

  it('scores correct answers and ends a quiz after the set number of songs', async () => {
    const { store, settings } = setup();
    settings.update({ mode: 'quiz', quizLength: 5 });
    await store.start();
    for (let i = 0; i < 5; i++) {
      answerCorrectly(store);
      expect(store.lastAnswerCorrect()).toBe(true);
      store.continue();
    }
    expect(store.phase()).toBe('finished');
    expect(store.finishReason()).toBe('quiz-complete');
    expect(store.score()).toBe(5);
  });

  it('keeps going after a wrong answer in quiz mode', async () => {
    const { store } = setup();
    await store.start();
    answerWrong(store);
    store.continue();
    expect(store.phase()).toBe('question');
    expect(store.score()).toBe(0);
  });

  it('ends endless mode at the first wrong answer', async () => {
    const { store, settings } = setup();
    settings.update({ mode: 'infinite' });
    await store.start();
    answerCorrectly(store);
    store.continue();
    answerWrong(store);
    store.continue();
    expect(store.phase()).toBe('finished');
    expect(store.finishReason()).toBe('wrong-answer');
    expect(store.score()).toBe(1);
  });

  it('ends when every song has been used', async () => {
    const { store, settings } = setup(makeTracks(4));
    settings.update({ mode: 'infinite' });
    await store.start();
    for (let i = 0; i < 4; i++) {
      answerCorrectly(store);
      store.continue();
    }
    expect(store.finishReason()).toBe('out-of-songs');
    expect(store.score()).toBe(4);
  });

  it('counts down and treats the end of time as a miss', async () => {
    vi.useFakeTimers();
    const { store, settings } = setup();
    settings.update({ difficulty: 'hard' });
    await store.start();
    expect(store.timeLeft()).toBe(10);
    vi.advanceTimersByTime(4000);
    expect(store.timeLeft()).toBe(6);
    vi.advanceTimersByTime(6000);
    expect(store.phase()).toBe('answered');
    expect(store.timedOut()).toBe(true);
    expect(store.lastAnswerCorrect()).toBe(false);
    expect(player.stop).toHaveBeenCalled();
  });

  it('ignores answers outside of a question', async () => {
    const { store } = setup();
    await store.start();
    answerCorrectly(store);
    answerCorrectly(store);
    expect(store.score()).toBe(1);
  });

  it('shows a helpful error when there are too few songs', async () => {
    const { store } = setup(makeTracks(3));
    await store.start();
    expect(store.phase()).toBe('error');
    expect(store.error()).toMatch(/listening history/);
  });

  it('shows a helpful error when Spotify fails', async () => {
    const { store } = setup();
    api.getTopTracks.mockRejectedValue(new HttpErrorResponse({ status: 429 }));
    await store.start();
    expect(store.phase()).toBe('error');
    expect(store.error()).toMatch(/busy/);
  });

  it('resets everything when a new game starts', async () => {
    const { store } = setup();
    await store.start();
    answerCorrectly(store);
    await store.start();
    expect(store.score()).toBe(0);
    expect(store.round()).toBe(1);
  });
});
