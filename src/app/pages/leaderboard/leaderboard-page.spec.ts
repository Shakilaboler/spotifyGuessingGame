import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import { createMemoryStore } from '../../core/storage/key-value-store';
import { LeaderboardService } from '../../game/leaderboard.service';
import { TEST_CONFIG, testProviders } from '../../../testing/test-helpers';
import { LeaderboardPage } from './leaderboard-page';

describe('LeaderboardPage', () => {
  async function render(names: string[] = []) {
    TestBed.configureTestingModule({
      imports: [LeaderboardPage],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ...testProviders(TEST_CONFIG, {
          local: createMemoryStore(),
          session: createMemoryStore(),
          redirect: vi.fn(),
        }),
      ],
    });
    const board = TestBed.inject(LeaderboardService);
    names.forEach((name, index) => board.add(name, 10 - index, 'quiz'));
    const fixture = TestBed.createComponent(LeaderboardPage);
    await fixture.whenStable();
    return { fixture, element: fixture.nativeElement as HTMLElement, board };
  }

  it('shows an empty state', async () => {
    const { element } = await render();
    expect(element.textContent).toContain('No scores yet');
    expect(element.querySelector('table')).toBeNull();
  });

  it('lists scores in a table with row headers', async () => {
    const { element } = await render(['Ana', 'Ben']);
    const rows = element.querySelectorAll('tbody tr');
    expect(rows).toHaveLength(2);
    expect(rows[0]?.querySelector('th[scope="row"]')?.textContent).toContain('Ana');
  });

  it('asks for confirmation before clearing', async () => {
    const { element, fixture, board } = await render(['Ana']);
    const clearButton = [...element.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Clear leaderboard'),
    );
    clearButton!.click();
    await fixture.whenStable();
    expect(board.entries()).toHaveLength(1);

    const confirm = [...element.querySelectorAll('button')].find((b) =>
      b.textContent?.includes('Yes, clear'),
    );
    confirm!.click();
    await fixture.whenStable();
    expect(board.entries()).toHaveLength(0);
    expect(element.textContent).toContain('The leaderboard is now empty.');
  });
});
