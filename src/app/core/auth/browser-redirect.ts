import { InjectionToken } from '@angular/core';

/** Sends the browser to another site. A token so tests can capture the URL instead. */
export const BROWSER_REDIRECT = new InjectionToken<(url: string) => void>('BROWSER_REDIRECT', {
  providedIn: 'root',
  factory: () => (url: string) => window.location.assign(url),
});
