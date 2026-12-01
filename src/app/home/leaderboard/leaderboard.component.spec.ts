import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { createMemoryStore } from '../../core/storage/key-value-store';
import { AnswerTrackerService } from '../../game/answer-tracker.service';
import { LeaderboardService } from '../../game/leaderboard.service';
import { TEST_CONFIG, testProviders } from '../../../testing/test-helpers';
import { LeaderboardComponent } from './leaderboard.component';

describe('LeaderboardComponent', () => {
  async function render(score = 3) {
    TestBed.configureTestingModule({
      imports: [LeaderboardComponent],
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
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    TestBed.inject(AnswerTrackerService).record(score, 'infinite', '/demo');
    const board = TestBed.inject(LeaderboardService);
    board.add('Ryan', 4, 'quiz');
    const fixture = TestBed.createComponent(LeaderboardComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const button = (text: string) =>
      [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === text)!;
    return { fixture, element, board, navigate, button };
  }

  async function submitName(
    fixture: Awaited<ReturnType<typeof render>>['fixture'],
    element: HTMLElement,
    name: string,
  ) {
    const input = element.querySelector<HTMLInputElement>('#userName')!;
    input.value = name;
    input.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    element.querySelector<HTMLButtonElement>('button[type="submit"]')!.click();
    await fixture.whenStable();
  }

  it('shows Game Over, the score and the saved scores', async () => {
    const { element } = await render();
    expect(element.querySelector('.game-over')?.textContent).toBe('Game Over!');
    expect(element.textContent).toContain('Correct Answers: 3');
    expect(element.querySelector('li')?.textContent).toContain('Ryan');
    expect(element.querySelector('li')?.textContent).toContain('4 points');
  });

  it('saves the score under the entered name only once', async () => {
    const { fixture, element, board } = await render();
    await submitName(fixture, element, 'Shakila');
    await submitName(fixture, element, 'Shakila');
    expect(board.entries().map((e) => [e.name, e.score])).toEqual([
      ['Ryan', 4],
      ['Shakila', 3],
    ]);
    expect(element.querySelectorAll('li')).toHaveLength(2);
  });

  it('ignores an empty name', async () => {
    const { fixture, element, board } = await render();
    await submitName(fixture, element, '   ');
    expect(board.entries()).toHaveLength(1);
  });

  it('clears the leaderboard', async () => {
    const { fixture, element, board, button } = await render();
    button('Clear Leaderboard').click();
    await fixture.whenStable();
    expect(board.entries()).toEqual([]);
    expect(element.querySelectorAll('li')).toHaveLength(0);
  });

  it('plays the same kind of game again, or goes home', async () => {
    const { navigate, button } = await render();
    button('Play Again!').click();
    expect(navigate).toHaveBeenCalledWith(['/demo']);
    button('Go to Home Page').click();
    expect(navigate).toHaveBeenCalledWith(['/home']);
  });
});
