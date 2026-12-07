/**
 * @file AbortSignal-based deadline enforcement for asynchronous operations.
 * @author Kishan Sah (Owner)
 */

/**
 * Error thrown when an operation exceeds its configured deadline.
 */
export class TimeoutError extends Error {
  /**
   * Creates a TimeoutError with the elapsed duration.
   */
  constructor(timeoutMs: number) {
    super(`Operation timed out after ${String(timeoutMs)}ms`);
    this.name = 'TimeoutError';
  }
}

/**
 * Executes an async operation with an AbortSignal that aborts after timeoutMs.
 */
export async function withTimeout<T>(
  fn: (signal: AbortSignal) => Promise<T>,
  timeoutMs: number,
): Promise<T> {
  const controller = new AbortController();
  const timerId = setTimeout(() => {
    controller.abort();
  }, timeoutMs);

  const timeoutPromise = new Promise<never>((_resolve, reject) => {
    controller.signal.addEventListener(
      'abort',
      () => {
        reject(new TimeoutError(timeoutMs));
      },
      { once: true },
    );
  });

  try {
    return await Promise.race([fn(controller.signal), timeoutPromise]);
  } finally {
    clearTimeout(timerId);
  }
}
