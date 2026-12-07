/**
 * @file Structured JSON logger with automatic secret-field redaction.
 * @author Kishan Sah (Owner)
 */

const SENSITIVE_KEYS = new Set([
  'apikey',
  'authorization',
  'token',
  'secret',
  'password',
]);

/**
 * Structured log metadata record.
 */
export type LogMeta = Readonly<Record<string, string | number | boolean>>;

/**
 * Logger interface used across server modules.
 */
export interface Logger {
  readonly info: (event: string, meta?: LogMeta) => void;
  readonly warn: (event: string, meta?: LogMeta) => void;
  readonly error: (event: string, meta?: LogMeta) => void;
}

function redactMeta(
  meta: LogMeta | undefined,
): Record<string, string | number | boolean> {
  if (!meta) {
    return {};
  }
  const clean: Record<string, string | number | boolean> = {};
  for (const [key, value] of Object.entries(meta)) {
    clean[key] = SENSITIVE_KEYS.has(key.toLowerCase()) ? '[REDACTED]' : value;
  }
  return clean;
}

function emit(level: 'info' | 'warn' | 'error', event: string, meta?: LogMeta): void {
  const line = JSON.stringify({
    ts: new Date().toISOString(),
    level,
    event,
    ...redactMeta(meta),
  });
  console[level](line);
}

/**
 * Default structured JSON logger.
 */
export const logger: Logger = {
  info: (event, meta) => {
    emit('info', event, meta);
  },
  warn: (event, meta) => {
    emit('warn', event, meta);
  },
  error: (event, meta) => {
    emit('error', event, meta);
  },
};
