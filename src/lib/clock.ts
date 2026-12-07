/**
 * @file Deterministic clock port and implementations for time-based calculations.
 * @author Kishan Sah (Owner)
 */

/**
 * Clock interface for obtaining current timestamps and ISO dates.
 */
export interface Clock {
  readonly nowMs: () => number;
  readonly todayIsoDate: () => string;
  readonly addDaysIso: (days: number) => string;
}

const MS_PER_DAY = 86_400_000;

function formatIsoDate(epochMs: number): string {
  return new Date(epochMs).toISOString().slice(0, 10);
}

/**
 * Creates a Clock pinned to a fixed epoch timestamp for hermetic testing.
 */
export function createFixedClock(epochMs: number): Clock {
  return {
    nowMs: () => epochMs,
    todayIsoDate: () => formatIsoDate(epochMs),
    addDaysIso: (days: number) => formatIsoDate(epochMs + Math.round(days) * MS_PER_DAY),
  };
}

/**
 * Production system clock backed by Date.now().
 */
export const systemClock: Clock = {
  nowMs: () => Date.now(),
  todayIsoDate: () => formatIsoDate(Date.now()),
  addDaysIso: (days: number) => formatIsoDate(Date.now() + Math.round(days) * MS_PER_DAY),
};
