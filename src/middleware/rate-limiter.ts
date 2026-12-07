/**
 * @file In-memory per-client fixed-window rate limiter middleware.
 * @author Kishan Sah (Owner)
 */
import type { MiddlewareHandler } from 'hono';
import type { Clock } from '../lib/clock';

interface Bucket {
  count: number;
  resetAtMs: number;
}

/**
 * Options for configuring the rate limiter middleware.
 */
export interface RateLimitOptions {
  readonly maxRequests: number;
  readonly windowMs: number;
  readonly clock: Clock;
}

function getClientKey(headers: Headers): string {
  const forwarded = headers.get('x-forwarded-for');
  if (forwarded) {
    const commaIdx = forwarded.indexOf(',');
    const first = (commaIdx === -1 ? forwarded : forwarded.slice(0, commaIdx)).trim();
    if (first) {
      return first;
    }
  }
  return headers.get('x-real-ip') ?? 'local-client';
}

/**
 * Creates a Hono middleware enforcing per-client request rate limits.
 */
export function rateLimiterMiddleware(options: RateLimitOptions): MiddlewareHandler {
  const buckets = new Map<string, Bucket>();

  return async (c, next) => {
    const key = getClientKey(c.req.raw.headers);
    const now = options.clock.nowMs();
    const existing = buckets.get(key);

    if (!existing || now >= existing.resetAtMs) {
      buckets.set(key, { count: 1, resetAtMs: now + options.windowMs });
      await next();
      return;
    }

    if (existing.count >= options.maxRequests) {
      const retrySec = Math.max(1, Math.ceil((existing.resetAtMs - now) / 1000));
      c.header('Retry-After', String(retrySec));
      return c.json({ error: 'Rate limit exceeded' }, 429);
    }

    existing.count += 1;
    await next();
  };
}
