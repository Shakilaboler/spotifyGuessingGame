import { TestBed } from '@angular/core/testing';

import { createMemoryStore } from '../core/storage/key-value-store';
import { TEST_CONFIG, testProviders } from '../../testing/test-helpers';
import { DEFAULT_SETTINGS, GameSettingsService, sanitizeSettings } from './game-settings.service';

describe('GameSettingsService', () => {
  const setup = (local = createMemoryStore()) => {
    TestBed.configureTestingModule({
      providers: testProviders(TEST_CONFIG, {
        local,
        session: createMemoryStore(),
        redirect: vi.fn(),
      }),
    });
    return TestBed.inject(GameSettingsService);
  };

  it('starts with the defaults', () => {
    expect(setup().settings()).toEqual(DEFAULT_SETTINGS);
  });

  it('saves settings so the next visit uses them', () => {
    const local = createMemoryStore();
    setup(local).update({ mode: 'infinite', difficulty: 'hard', source: 'genre', genre: 'jazz' });
    TestBed.resetTestingModule();
    expect(setup(local).settings()).toMatchObject({
      mode: 'infinite',
      difficulty: 'hard',
      source: 'genre',
      genre: 'jazz',
    });
  });

  it('ignores invalid and corrupted values', () => {
    expect(sanitizeSettings({ mode: 'speedrun', quizLength: 999, genre: 'polka' })).toEqual(
      DEFAULT_SETTINGS,
    );
    const local = createMemoryStore();
    local.setItem('whos-who.settings', '{broken');
    expect(setup(local).settings()).toEqual(DEFAULT_SETTINGS);
  });

  it('resets to the defaults', () => {
    const service = setup();
    service.update({ difficulty: 'hard' });
    service.reset();
    expect(service.settings()).toEqual(DEFAULT_SETTINGS);
  });
});
