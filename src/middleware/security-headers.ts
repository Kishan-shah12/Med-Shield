/**
 * @file Hardened HTTP security headers and API no-store cache middleware.
 * @author Kishan Sah (Owner)
 */
import type { MiddlewareHandler } from 'hono';
import { SECURITY_HEADERS } from '../config/constants';

/**
 * Applies CSP, nosniff, Referrer-Policy, and no-store on API routes.
 */
export function securityHeadersMiddleware(): MiddlewareHandler {
  return async (c, next) => {
    await next();
    for (const [header, value] of SECURITY_HEADERS) {
      c.header(header, value);
    }
    if (c.req.path.startsWith('/api/')) {
      c.header('Cache-Control', 'no-store');
    }
  };
}
