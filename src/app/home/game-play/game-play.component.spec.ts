import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';

import { createMemoryStore } from '../../core/storage/key-value-store';
import { AnswerTrackerService } from '../../game/answer-tracker.service';
import { DEMO_TRACKS, DEMO_TRACK_LIST } from '../../game/demo/demo-tracks';
import { RANDOM_SOURCE, REVEAL_MS } from '../../game/game.store';
import { TEST_CONFIG, testProviders } from '../../../testing/test-helpers';
import { GamePlayComponent } from './game-play.component';

describe('GamePlayComponent in demo mode', () => {
  async function render() {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    TestBed.configureTestingModule({
      imports: [GamePlayComponent],
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting(),
        ...testProviders(TEST_CONFIG, {
          local: createMemoryStore(),
          session: createMemoryStore(),
          redirect: vi.fn(),
        }),
        { provide: DEMO_TRACKS, useValue: DEMO_TRACK_LIST },
        { provide: RANDOM_SOURCE, useValue: () => 0 },
      ],
    });
    const navigate = vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    const fixture = TestBed.createComponent(GamePlayComponent);
    await fixture.whenStable();
    const element = fixture.nativeElement as HTMLElement;
    const answers = () => [...element.querySelectorAll<HTMLButtonElement>('.answers button')];
    return { fixture, element, navigate, answers };
  }

  afterEach(() => vi.useRealTimers());

  it('shows the original game screen with four demo songs', async () => {
    const { element, answers } = await render();
    expect(element.querySelector('h2')?.textContent).toBe('Game Play');
    expect(element.querySelector('.countdown-text')?.textContent?.trim()).toBe('30');
    expect(element.querySelector('.question-mark-overlay')?.textContent).toBe('?');
    expect(element.querySelector('audio[controls]')).not.toBeNull();
    expect(answers()).toHaveLength(4);
    expect(answers()[0]?.textContent).toMatch(/ by /);
  });

  it('reveals the cover with Correct! or Incorrect! and then ends infinite mode on a miss', async () => {
    const { fixture, element, navigate, answers } = await render();
    // With a random source of 0 the answer is the first demo song.
    const right = answers().find((b) => b.textContent?.includes(DEMO_TRACK_LIST[0]!.name))!;
    right.click();
    await fixture.whenStable();
    expect(element.querySelector('.answer-message')?.textContent?.trim()).toBe('Correct!');
    expect(element.querySelector('.question-mark-overlay')).toBeNull();
    expect(element.querySelector('.loading-indicator')?.textContent).toContain(
      'Loading next song...',
    );

    await vi.advanceTimersByTimeAsync(REVEAL_MS);
    await fixture.whenStable();
    expect(element.querySelector('.answer-message')).toBeNull();
    const wrong = answers().find((b) => !b.textContent?.includes(DEMO_TRACK_LIST[1]!.name))!;
    wrong.click();
    await fixture.whenStable();
    expect(element.querySelector('.answer-message')?.textContent?.trim()).toBe('Incorrect!');

    await vi.advanceTimersByTimeAsync(REVEAL_MS);
    await fixture.whenStable();
    expect(navigate).toHaveBeenCalledWith(['/leaderboard']);
    const tracker = TestBed.inject(AnswerTrackerService);
    expect(tracker.correctAnswerCount()).toBe(1);
    expect(tracker.playRoute()).toBe('/demo');
  });

  it('fades the ? cover as time runs out because the demo has no sound', async () => {
    const { fixture, element } = await render();
    const overlay = () => element.querySelector<HTMLElement>('.question-mark-overlay')!;
    expect(Number(overlay().style.opacity)).toBe(1);
    await vi.advanceTimersByTimeAsync(15_000);
    await fixture.whenStable();
    expect(Number(overlay().style.opacity)).toBeCloseTo(0.65, 2);
  });
});
