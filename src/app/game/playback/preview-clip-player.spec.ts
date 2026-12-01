import { TestBed } from '@angular/core/testing';

import { GameTrack } from '../../core/spotify/spotify-models';
import { PreviewClipPlayer } from './preview-clip-player';

const track: GameTrack = {
  id: 'itunes-1',
  uri: 'itunes:track:1',
  name: 'Song',
  artists: 'Artist',
  albumName: 'Album',
  albumArtUrl: null,
  previewUrl: 'https://example.test/1.m4a',
  durationMs: 200_000,
};

describe('PreviewClipPlayer', () => {
  function setup(play: () => Promise<void>) {
    TestBed.configureTestingModule({ providers: [PreviewClipPlayer] });
    const player = TestBed.inject(PreviewClipPlayer);
    const audio = document.createElement('audio');
    audio.play = vi.fn(play);
    audio.pause = vi.fn();
    player.attach(audio);
    return { player, audio };
  }

  it('plays the preview', async () => {
    const { player, audio } = setup(() => Promise.resolve());
    await player.play(track);
    expect(audio.src).toBe(track.previewUrl);
    expect(player.source()).toBe('preview');
    expect(player.status()).toBe('playing');
  });

  it('starts a blocked song on the next tap', async () => {
    let allowed = false;
    const { player, audio } = setup(() =>
      allowed ? Promise.resolve() : Promise.reject(new Error('blocked')),
    );
    await player.play(track);
    expect(player.status()).toBe('blocked');
    allowed = true;
    document.dispatchEvent(new Event('pointerdown'));
    await Promise.resolve();
    await Promise.resolve();
    expect(audio.play).toHaveBeenCalledTimes(2);
    expect(player.status()).toBe('playing');
  });

  it('does not start a stopped song on a tap', async () => {
    const { player, audio } = setup(() => Promise.reject(new Error('blocked')));
    await player.play(track);
    player.stop();
    document.dispatchEvent(new Event('pointerdown'));
    expect(audio.play).toHaveBeenCalledTimes(1);
  });

  it('has no sound for a song with no preview', async () => {
    const { player } = setup(() => Promise.resolve());
    await player.play({ ...track, previewUrl: null });
    expect(player.source()).toBe('none');
  });
});
