import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { createMemoryStore } from '../../core/storage/key-value-store';
import { TEST_CONFIG, testProviders } from '../../../testing/test-helpers';
import { HomePage } from './home-page';

describe('HomePage', () => {
  async function render(config = TEST_CONFIG, session = createMemoryStore()) {
    const redirect = vi.fn();
    TestBed.configureTestingModule({
      imports: [HomePage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ...testProviders(config, { local: createMemoryStore(), session, redirect }),
      ],
    });
    const fixture = TestBed.createComponent(HomePage);
    await fixture.whenStable();
    return { element: fixture.nativeElement as HTMLElement, fixture, redirect };
  }

  it('shows the login button when logged out', async () => {
    const { element } = await render();
    const button = element.querySelector('button');
    expect(button?.textContent).toContain('Log in with Spotify');
  });

  it('starts the PKCE login on click', async () => {
    const { element, fixture, redirect } = await render();
    element.querySelector('button')!.click();
    await fixture.whenStable();
    await vi.waitFor(() => expect(redirect).toHaveBeenCalled());
    expect(String(redirect.mock.calls[0]?.[0])).toContain('code_challenge_method=S256');
  });

  it('offers the demo and setup steps when no client id is configured', async () => {
    const { element } = await render({ ...TEST_CONFIG, spotifyClientId: '' });
    expect(element.querySelector('a[href="/demo"]')?.textContent).toContain('Play the demo');
    expect(element.textContent).toContain('Spotify login is not set up on this copy');
    expect(element.querySelector('button')).toBeNull();
  });

  it('offers the demo next to the login button', async () => {
    const { element } = await render();
    expect(element.querySelector('a[href="/demo"]')?.textContent).toContain('Try the demo');
  });

  it('shows the play link when logged in', async () => {
    const session = createMemoryStore();
    session.setItem(
      'whos-who.token',
      JSON.stringify({
        accessToken: 'a',
        refreshToken: 'r',
        expiresAt: Date.now() + 3_600_000,
        scope: '',
      }),
    );
    const { element } = await render(TEST_CONFIG, session);
    const link = element.querySelector('a[href="/play"]');
    expect(link?.textContent).toContain('Play now');
    expect(element.textContent).toContain('Quiz of 5 songs from your top tracks');
  });
});
