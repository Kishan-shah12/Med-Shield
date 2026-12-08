/**
 * @file Application-wide constants, thresholds, operational limits, and security headers.
 * @author Kishan Sah (Owner)
 */

/**
 * Urgency classification thresholds in Days of Stock Remaining (DoS).
 */
export const URGENCY_THRESHOLDS = {
  criticalDays: 7,
  warningDays: 14,
  watchDays: 30,
} as const;

/**
 * Default supply-chain planning parameters.
 */
export const SUPPLY_DEFAULTS = {
  safetyBufferDays: 7,
  minShelfLifeAfterTransferDays: 14,
  maxDailyBurnWeightDecay: 0.7,
  forecastHorizonDays: 90,
} as const;

/**
 * Operational, rate-limit, payload, AI, and cache bounds.
 */
export const LIMITS = {
  maxPayloadBytes: 65536,
  maxFacilities: 25,
  maxMedicines: 50,
  maxInventoryRows: 500,
  rateLimitMax: 60,
  rateLimitWindowMs: 60_000,
  aiTimeoutMs: 12_000,
  aiMaxTokens: 500,
  aiMaxAttempts: 2,
  cacheMaxEntries: 128,
  cacheTtlMs: 300_000,
} as const;

/**
 * Hardened HTTP security headers applied to all responses.
 */
export const SECURITY_HEADERS: ReadonlyArray<readonly [string, string]> = [
  [
    'Content-Security-Policy',
    "default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self'; connect-src 'self'; object-src 'none'; base-uri 'self'; frame-ancestors 'none'; form-action 'self'",
  ],
  ['X-Content-Type-Options', 'nosniff'],
  ['X-Frame-Options', 'DENY'],
  ['Strict-Transport-Security', 'max-age=31536000; includeSubDomains'],
  ['Cross-Origin-Resource-Policy', 'same-origin'],
  ['Referrer-Policy', 'strict-origin-when-cross-origin'],
  ['Permissions-Policy', 'camera=(), microphone=(), geolocation=()'],
];
