import { TestBed } from '@angular/core/testing';

import { createMemoryStore } from '../core/storage/key-value-store';
import { TEST_CONFIG, testProviders } from '../../testing/test-helpers';
import { LeaderboardService, MAX_ENTRIES } from './leaderboard.service';

describe('LeaderboardService', () => {
  const setup = (local = createMemoryStore()) => {
    TestBed.configureTestingModule({
      providers: testProviders(TEST_CONFIG, {
        local,
        session: createMemoryStore(),
        redirect: vi.fn(),
      }),
    });
    return TestBed.inject(LeaderboardService);
  };

  it('ranks scores from highest to lowest and returns the rank', () => {
    const board = setup();
    expect(board.add('Ana', 3, 'quiz', new Date('2026-01-01'))).toBe(1);
    expect(board.add('Ben', 5, 'quiz', new Date('2026-01-02'))).toBe(1);
    expect(board.add('Cy', 4, 'infinite', new Date('2026-01-03'))).toBe(2);
    expect(board.entries().map((e) => e.name)).toEqual(['Ben', 'Cy', 'Ana']);
  });

  it('breaks ties in favor of the earlier score', () => {
    const board = setup();
    board.add('First', 2, 'quiz', new Date('2026-01-01'));
    expect(board.add('Second', 2, 'quiz', new Date('2026-01-02'))).toBe(2);
  });

  it('keeps only the top 10', () => {
    const board = setup();
    for (let i = 1; i <= MAX_ENTRIES + 2; i++) board.add(`P${i}`, i, 'quiz');
    expect(board.entries()).toHaveLength(MAX_ENTRIES);
    expect(board.entries().at(-1)?.score).toBe(3);
    expect(board.add('Low', 1, 'quiz')).toBeNull();
  });

  it('cleans names and rejects empty ones', () => {
    const board = setup();
    expect(board.add('   ', 3, 'quiz')).toBeNull();
    board.add('  A   very    long name that keeps going  ', 3, 'quiz');
    expect(board.entries()[0]?.name).toBe('A very long name tha');
  });

  it('persists and survives corrupted storage', () => {
    const local = createMemoryStore();
    setup(local).add('Ana', 3, 'quiz');
    TestBed.resetTestingModule();
    expect(setup(local).entries()).toHaveLength(1);

    TestBed.resetTestingModule();
    local.setItem('whos-who.leaderboard', JSON.stringify([{ name: 'x', score: 'NaN' }, 'junk']));
    expect(setup(local).entries()).toEqual([]);
  });

  it('knows when a score qualifies', () => {
    const board = setup();
    expect(board.qualifies(0)).toBe(false);
    expect(board.qualifies(1)).toBe(true);
  });

  it('clears all scores', () => {
    const board = setup();
    board.add('Ana', 3, 'quiz');
    board.clear();
    expect(board.entries()).toEqual([]);
  });
});
