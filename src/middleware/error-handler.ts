/**
 * @file Global Hono error handler returning sanitized 500 JSON responses.
 * @author Kishan Sah (Owner)
 */
import type { ErrorHandler } from 'hono';
import type { Logger } from '../lib/logger';

/**
 * Creates a global error handler that logs details internally without leaking them.
 */
export function createErrorHandler(logger: Logger): ErrorHandler {
  return (err, c) => {
    logger.error('unhandled_route_error', {
      path: c.req.path,
      message: err.message,
    });
    return c.json({ error: 'Internal server error' }, 500);
  };
}
