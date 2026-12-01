import { makeTrack, makeTracks } from '../../testing/test-helpers';
import { buildQuestion, choiceLabel, shuffle, uniqueTracks } from './question-builder';

/** Repeatable random numbers for tests. */
function seeded(seed = 42): () => number {
  let value = seed;
  return () => {
    value = (value * 16807) % 2147483647;
    return (value - 1) / 2147483646;
  };
}

describe('question builder', () => {
  it('shuffles without losing or changing items', () => {
    const items = [1, 2, 3, 4, 5, 6];
    const result = shuffle(items, seeded());
    expect([...result].sort()).toEqual(items);
    expect(items).toEqual([1, 2, 3, 4, 5, 6]);
  });

  it('removes duplicate ids and duplicate song labels', () => {
    const a = makeTrack('a');
    const sameSongOtherId = makeTrack('b', { name: a.name, artists: a.artists });
    expect(uniqueTracks([a, a, sameSongOtherId, makeTrack('c')]).map((t) => t.id)).toEqual([
      'a',
      'c',
    ]);
  });

  it('builds four distinct choices that include the answer', () => {
    const question = buildQuestion(makeTracks(10), new Set(), seeded());
    expect(question).not.toBeNull();
    const ids = question!.choices.map((t) => t.id);
    expect(ids).toHaveLength(4);
    expect(new Set(ids).size).toBe(4);
    expect(ids).toContain(question!.answer.id);
    expect(new Set(question!.choices.map(choiceLabel)).size).toBe(4);
  });

  it('never repeats an answer that was already used', () => {
    const pool = makeTracks(6);
    const used = new Set(['1', '2', '3', '4', '5']);
    expect(buildQuestion(pool, used, seeded())?.answer.id).toBe('6');
  });

  it('can still use old answers as wrong choices', () => {
    const pool = makeTracks(4);
    const question = buildQuestion(pool, new Set(['1', '2', '3']), seeded());
    expect(question?.answer.id).toBe('4');
    expect(question?.choices).toHaveLength(4);
  });

  it('returns null when every song was used or the pool is too small', () => {
    expect(buildQuestion(makeTracks(4), new Set(['1', '2', '3', '4']))).toBeNull();
    expect(buildQuestion(makeTracks(3), new Set())).toBeNull();
  });
});
