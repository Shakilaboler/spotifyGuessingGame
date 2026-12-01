import { InjectionToken } from '@angular/core';

/** The small part of the Web Storage API the app needs. Easy to fake in tests. */
export interface KeyValueStore {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
}

/** In-memory store. Used in tests and when browser storage is blocked. */
export function createMemoryStore(): KeyValueStore {
  const values = new Map<string, string>();
  return {
    getItem: (key) => values.get(key) ?? null,
    setItem: (key, value) => void values.set(key, value),
    removeItem: (key) => void values.delete(key),
  };
}

/**
 * Wraps browser storage so a blocked or full storage area never crashes the app.
 * Some private browsing modes throw on every storage call.
 */
export function createSafeStore(getStorage: () => Storage): KeyValueStore {
  const fallback = createMemoryStore();
  const attempt = <T>(action: (storage: Storage) => T, onFail: () => T): T => {
    try {
      return action(getStorage());
    } catch {
      return onFail();
    }
  };
  return {
    getItem: (key) =>
      attempt(
        (s) => s.getItem(key),
        () => fallback.getItem(key),
      ),
    setItem: (key, value) =>
      attempt(
        (s) => s.setItem(key, value),
        () => fallback.setItem(key, value),
      ),
    removeItem: (key) =>
      attempt(
        (s) => s.removeItem(key),
        () => fallback.removeItem(key),
      ),
  };
}

/** Long-lived data: settings and the leaderboard. */
export const LOCAL_STORE = new InjectionToken<KeyValueStore>('LOCAL_STORE', {
  providedIn: 'root',
  factory: () => createSafeStore(() => window.localStorage),
});

/** Data for this tab only: login tokens and the PKCE verifier. */
export const SESSION_STORE = new InjectionToken<KeyValueStore>('SESSION_STORE', {
  providedIn: 'root',
  factory: () => createSafeStore(() => window.sessionStorage),
});
