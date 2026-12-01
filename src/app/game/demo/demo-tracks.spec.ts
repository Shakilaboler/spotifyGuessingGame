import { QUIZ_LENGTH } from '../game-settings.service';
import { uniqueTracks } from '../question-builder';
import { DEMO_TRACK_LIST } from './demo-tracks';

describe('demo tracks', () => {
  it('has enough unique songs for a full quiz', () => {
    expect(DEMO_TRACK_LIST.length).toBeGreaterThanOrEqual(QUIZ_LENGTH);
    expect(uniqueTracks(DEMO_TRACK_LIST)).toHaveLength(DEMO_TRACK_LIST.length);
  });

  it('never points at Spotify or any audio file', () => {
    for (const track of DEMO_TRACK_LIST) {
      expect(track.previewUrl).toBeNull();
      expect(track.uri.startsWith('demo:')).toBe(true);
      expect(track.albumArtUrl).toMatch(/^demo-art\/[a-z-]+\.svg$/);
    }
  });
});
