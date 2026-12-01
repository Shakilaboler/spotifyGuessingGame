import { HttpErrorResponse } from '@angular/common/http';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { SpotifyApiService } from '../core/spotify/spotify-api.service';
import { GameTrack } from '../core/spotify/spotify-models';
import { createMemoryStore } from '../core/storage/key-value-store';
import { TEST_CONFIG, makeTracks, testProviders } from '../../testing/test-helpers';
import { GameStore, RANDOM_SOURCE, REVEAL_MS } from './game.store';
import { GameSettingsService, QUIZ_LENGTH } from './game-settings.service';
import { AudioSource, CLIP_PLAYER, ClipPlayer, PlayerStatus } from './playback/clip-player';

function fakePlayer() {
  return {
    status: signal<PlayerStatus>('idle'),
    source: signal<AudioSource>('none'),
    unavailableReason: signal<string | null>(null),
    prepare: vi.fn().mockResolvedValue(undefined),
    attach: vi.fn(),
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

  function setup(tracks: GameTrack[] = makeTracks(16)) {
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

  it('shows the answer for 5 seconds, then moves to the next song on its own', async () => {
    vi.useFakeTimers();
    const { store } = setup();
    await store.start();
    answerCorrectly(store);
    expect(store.phase()).toBe('answered');
    expect(store.lastAnswerCorrect()).toBe(true);
    vi.advanceTimersByTime(REVEAL_MS - 1);
    expect(store.phase()).toBe('answered');
    vi.advanceTimersByTime(1);
    expect(store.phase()).toBe('question');
    expect(store.round()).toBe(2);
  });

  it('plays a quiz of 10 songs and keeps going after wrong answers', async () => {
    vi.useFakeTimers();
    const { store, settings } = setup();
    settings.update({ mode: 'quiz' });
    await store.start();
    answerWrong(store);
    vi.advanceTimersByTime(REVEAL_MS);
    expect(store.phase()).toBe('question');
    for (let round = 2; round <= QUIZ_LENGTH; round++) {
      answerCorrectly(store);
      vi.advanceTimersByTime(REVEAL_MS);
    }
    expect(store.phase()).toBe('finished');
    expect(store.finishReason()).toBe('quiz-complete');
    expect(store.score()).toBe(QUIZ_LENGTH - 1);
  });

  it('ends infinite mode at the first wrong answer', async () => {
    const { store } = setup();
    expect(store.settings().mode).toBe('infinite');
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
    const { store } = setup(makeTracks(4));
    await store.start();
    for (let i = 0; i < 4; i++) {
      answerCorrectly(store);
      store.continue();
    }
    expect(store.finishReason()).toBe('out-of-songs');
    expect(store.score()).toBe(4);
  });

  it('counts down the playback time and stops the music at 0', async () => {
    vi.useFakeTimers();
    const { store, settings } = setup();
    settings.update({ difficulty: 'hard' });
    await store.start();
    expect(store.timeLeft()).toBe(10);
    vi.advanceTimersByTime(4000);
    expect(store.timeLeft()).toBe(6);
    player.stop.mockClear();
    vi.advanceTimersByTime(6000);
    expect(store.timeLeft()).toBe(0);
    expect(player.stop).toHaveBeenCalledTimes(1);
    vi.advanceTimersByTime(5000);
    expect(store.timeLeft()).toBe(0);
    // As in the original game, the player can still answer after the clip ends.
    expect(store.phase()).toBe('question');
    answerCorrectly(store);
    expect(store.score()).toBe(1);
  });

  it('runs exactly one countdown per song', async () => {
    vi.useFakeTimers();
    const { store } = setup();
    await store.start();
    answerCorrectly(store);
    vi.advanceTimersByTime(REVEAL_MS);
    expect(store.timeLeft()).toBe(30);
    vi.advanceTimersByTime(1000);
    expect(store.timeLeft()).toBe(29);
  });

  it('counts only the first answer for each song', async () => {
    const { store } = setup();
    await store.start();
    answerCorrectly(store);
    answerCorrectly(store);
    answerWrong(store);
    expect(store.score()).toBe(1);
    expect(store.lastAnswerCorrect()).toBe(true);
  });

  it('never asks the same song twice in one game', async () => {
    const { store } = setup();
    await store.start();
    const seen = new Set<string>();
    for (let i = 0; i < 16; i++) {
      const id = store.question()!.answer.id;
      expect(seen.has(id)).toBe(false);
      seen.add(id);
      answerCorrectly(store);
      store.continue();
    }
  });

  it('stops all timers when the game page closes', async () => {
    vi.useFakeTimers();
    const { store } = setup();
    await store.start();
    answerCorrectly(store);
    TestBed.resetTestingModule();
    expect(vi.getTimerCount()).toBe(0);
    expect(store.round()).toBe(1);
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
