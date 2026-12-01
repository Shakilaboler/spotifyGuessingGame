import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { createMemoryStore } from '../core/storage/key-value-store';
import { TEST_CONFIG, loggedInSession, testProviders } from '../../testing/test-helpers';
import { HomeComponent } from './home.component';

describe('HomeComponent', () => {
  async function render(config = TEST_CONFIG, session = createMemoryStore()) {
    const redirect = vi.fn();
    TestBed.configureTestingModule({
      imports: [HomeComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ...testProviders(config, { local: createMemoryStore(), session, redirect }),
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(HomeComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === text);
    return { element, fixture, redirect, navigate, button };
  }

  it('shows the original title and buttons', async () => {
    const { element, button } = await render({ ...TEST_CONFIG, spotifyClientId: '' });
    expect(element.querySelector('h2')?.textContent).toBe("Who's Who? Spotify Guessing Game!");
    expect(button('Play Game')).toBeDefined();
    expect(button('Game Configuration')).toBeDefined();
    expect(button('Play Demo')).toBeUndefined();
  });

  it('plays the demo when Spotify login is not set up', async () => {
    const { fixture, navigate, button } = await render({ ...TEST_CONFIG, spotifyClientId: '' });
    button('Play Game')!.click();
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith(['/demo']);
  });

  it('starts the PKCE login from Play Game and offers the demo too', async () => {
    const { fixture, redirect, navigate, button } = await render();
    button('Play Demo')!.click();
    expect(navigate).toHaveBeenCalledWith(['/demo']);
    button('Play Game')!.click();
    await fixture.whenStable();
    await vi.waitFor(() => expect(redirect).toHaveBeenCalled());
    expect(String(redirect.mock.calls[0]?.[0])).toContain('code_challenge_method=S256');
  });

  it('plays with Spotify when logged in', async () => {
    const { fixture, navigate, button } = await render(TEST_CONFIG, loggedInSession());
    expect(button('Log Out')).toBeDefined();
    expect(button('Play Demo')).toBeUndefined();
    button('Play Game')!.click();
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith(['/play']);
  });

  it('opens the configuration page', async () => {
    const { navigate, button } = await render();
    button('Game Configuration')!.click();
    expect(navigate).toHaveBeenCalledWith(['/configure']);
  });
});
