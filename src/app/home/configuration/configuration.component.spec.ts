import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { createMemoryStore } from '../../core/storage/key-value-store';
import { GameSettingsService } from '../../game/game-settings.service';
import { TEST_CONFIG, loggedInSession, testProviders } from '../../../testing/test-helpers';
import { ConfigurationComponent } from './configuration.component';

describe('ConfigurationComponent', () => {
  async function render(config = TEST_CONFIG, session = createMemoryStore()) {
    TestBed.configureTestingModule({
      imports: [ConfigurationComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ...testProviders(config, { local: createMemoryStore(), session, redirect: vi.fn() }),
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(ConfigurationComponent);
    await fixture.whenStable();
    return {
      fixture,
      navigate,
      element: fixture.nativeElement as HTMLElement,
      settings: TestBed.inject(GameSettingsService),
    };
  }

  it('shows the original options with Infinite Mode and Easy selected', async () => {
    const { element } = await render();
    expect(element.querySelector('h2')?.textContent).toBe('Game Configuration');
    expect(element.querySelector<HTMLInputElement>('#infiniteMode')?.checked).toBe(true);
    expect(element.querySelector<HTMLInputElement>('#quizMode')?.checked).toBe(false);
    expect(element.querySelector<HTMLSelectElement>('#difficulty')?.value).toBe('easy');
    expect(
      [...element.querySelectorAll('#difficulty option')].map((o) => o.textContent?.trim()),
    ).toEqual([
      'Easy - 30 seconds of playback',
      'Medium - 20 seconds of playback',
      'Hard - 10 seconds of playback',
    ]);
    expect(element.querySelector('#songSource')).toBeNull();
  });

  it('saves the configuration and starts the game', async () => {
    const { element, fixture, navigate, settings } = await render({
      ...TEST_CONFIG,
      spotifyClientId: '',
    });
    element.querySelector<HTMLInputElement>('#quizMode')!.click();
    const difficulty = element.querySelector<HTMLSelectElement>('#difficulty')!;
    difficulty.value = 'hard';
    difficulty.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
    expect(settings.settings()).toMatchObject({ mode: 'quiz', difficulty: 'hard' });
    expect(navigate).toHaveBeenCalledWith(['/demo']);
  });

  it('lets a logged in player pick where the songs come from', async () => {
    const { element, fixture, settings } = await render(TEST_CONFIG, loggedInSession());
    const source = element.querySelector<HTMLSelectElement>('#songSource')!;
    source.value = 'genre';
    source.dispatchEvent(new Event('change'));
    await fixture.whenStable();
    const genre = element.querySelector<HTMLSelectElement>('#genre')!;
    genre.value = 'jazz';
    genre.dispatchEvent(new Event('change'));
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
    expect(settings.settings()).toMatchObject({ source: 'genre', genre: 'jazz' });
  });

  it('goes back home without saving', async () => {
    const { element, navigate, settings } = await render();
    element.querySelector<HTMLInputElement>('#quizMode')!.click();
    element.querySelector<HTMLButtonElement>('button[type="button"]')!.click();
    expect(navigate).toHaveBeenCalledWith(['/home']);
    expect(settings.settings().mode).toBe('infinite');
  });
});
