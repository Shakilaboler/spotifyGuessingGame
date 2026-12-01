import { GameTrack } from '../core/spotify/spotify-models';

/** Returns a number in [0, 1). Injected so tests can be repeatable. */
export type RandomSource = () => number;

export const CHOICES_PER_QUESTION = 4;

export interface Question {
  answer: GameTrack;
  /** Four tracks in random order. Exactly one is the answer. */
  choices: GameTrack[];
}

/** The text on an answer button. */
export function choiceLabel(track: GameTrack): string {
  return `${track.name} by ${track.artists}`;
}

/** Fisher-Yates shuffle. Returns a new array. */
export function shuffle<T>(items: readonly T[], random: RandomSource = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [result[i], result[j]] = [result[j] as T, result[i] as T];
  }
  return result;
}

/**
 * Removes repeats. The same song often appears more than once,
 * for example as a single and on an album, so labels must be unique too.
 */
export function uniqueTracks(tracks: readonly GameTrack[]): GameTrack[] {
  const seenIds = new Set<string>();
  const seenLabels = new Set<string>();
  const result: GameTrack[] = [];
  for (const track of tracks) {
    const label = choiceLabel(track).toLowerCase();
    if (seenIds.has(track.id) || seenLabels.has(label)) continue;
    seenIds.add(track.id);
    seenLabels.add(label);
    result.push(track);
  }
  return result;
}

/**
 * Picks an unused track as the answer and three other tracks from the pool as wrong choices.
 * Returns null when the pool cannot make a fair question.
 */
export function buildQuestion(
  pool: readonly GameTrack[],
  usedIds: ReadonlySet<string>,
  random: RandomSource = Math.random,
): Question | null {
  const unique = uniqueTracks(pool);
  if (unique.length < CHOICES_PER_QUESTION) return null;

  const candidates = unique.filter((track) => !usedIds.has(track.id));
  const answer = candidates[Math.floor(random() * candidates.length)];
  if (!answer) return null;

  const wrong = shuffle(
    unique.filter((track) => track.id !== answer.id),
    random,
  ).slice(0, CHOICES_PER_QUESTION - 1);

  return { answer, choices: shuffle([answer, ...wrong], random) };
}
