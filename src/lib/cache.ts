/**
 * @file Bounded in-memory TTL cache for content-addressed results.
 * @author Kishan Sah (Owner)
 */
import type { Clock } from './clock';

interface CacheEntry<T> {
  readonly value: T;
  readonly expiresAtMs: number;
}

/**
 * Content-addressed TTL cache interface.
 */
export interface TtlCache<T> {
  readonly get: (key: string) => T | undefined;
  readonly set: (key: string, value: T) => void;
  readonly size: () => number;
}

/**
 * Creates a bounded TTL cache that evicts the oldest entry when full.
 */
export function createTtlCache<T>(
  maxEntries: number,
  ttlMs: number,
  clock: Clock,
): TtlCache<T> {
  const store = new Map<string, CacheEntry<T>>();

  return {
    get: (key: string): T | undefined => {
      const entry = store.get(key);
      if (!entry) {
        return undefined;
      }
      if (clock.nowMs() >= entry.expiresAtMs) {
        store.delete(key);
        return undefined;
      }
      return entry.value;
    },
    set: (key: string, value: T): void => {
      if (store.size >= maxEntries && !store.has(key)) {
        const oldestKey = store.keys().next().value;
        store.delete(String(oldestKey));
      }
      store.set(key, { value, expiresAtMs: clock.nowMs() + ttlMs });
    },
    size: () => store.size,
  };
}
