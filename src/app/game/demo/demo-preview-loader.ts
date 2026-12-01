import { InjectionToken } from '@angular/core';

import { GameTrack } from '../../core/spotify/spotify-models';
import { RandomSource } from '../question-builder';

/** Loads real songs with previews for demo mode. Provided on the demo route only. */
export const DEMO_PREVIEW_LOADER = new InjectionToken<
  (random: RandomSource) => Promise<GameTrack[]>
>('DEMO_PREVIEW_LOADER');
