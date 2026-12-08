# Security — MedShield

MedShield is engineered with defense-in-depth across HTTP admission, runtime validation, AI prompt/output safety, and XSS prevention.

## Admission Gate (Chain of Responsibility)
Implemented in [admission-gate.ts](file:///Users/kishansah/Med%20Shield/src/middleware/admission-gate.ts) and [rate-limiter.ts](file:///Users/kishansah/Med%20Shield/src/middleware/rate-limiter.ts) for all `POST /api/*` routes (with [api/index.ts](file:///Users/kishansah/Med%20Shield/api/index.ts) normalizing `x-forwarded-host`/`x-forwarded-proto` before origin checks):
1. **`requireJson` (415)**: Rejects any request whose `Content-Type` is not `application/json` (mitigates simple-request CSRF).
2. **`sameOriginOnly` (403)**: Rejects cross-origin `Origin`, `'null'` `Origin`, malformed `Origin`, and non-same-origin `Sec-Fetch-Site` headers.
3. **`withinSizeLimit` (413)**: Checks `Content-Length` and enforces a streaming byte counter (`LIMITS.maxPayloadBytes = 65536`) even when `Content-Length` is omitted.
4. **Bounded Rate Limiter (429)**: Runs *after* admission checks on `POST /api/*` (so rejected `415`/`403`/`413` requests never spend rate-limit budget), prunes expired buckets, and caps memory at `maxBuckets = 1000`.

## Schema Validation & Hardened Headers
- All incoming payloads are validated with strict Zod `.strict()` schemas in [schemas.ts](file:///Users/kishansah/Med%20Shield/src/features/inventory/schemas.ts) and referential integrity checks in [normalize.ts](file:///Users/kishansah/Med%20Shield/src/features/inventory/normalize.ts).
- Frontend validates API responses in [validate.js](file:///Users/kishansah/Med%20Shield/public/js/validate.js) before rendering.
- [security-headers.ts](file:///Users/kishansah/Med%20Shield/src/middleware/security-headers.ts) sets `Content-Security-Policy` (`img-src 'self'`, `connect-src 'self'`), `Strict-Transport-Security`, `X-Frame-Options: DENY`, `Cross-Origin-Resource-Policy: same-origin`, `X-Content-Type-Options: nosniff`, `Referrer-Policy`, `Permissions-Policy`, and `Cache-Control: no-store` on `/api/*`.
- Cached AI briefings are validated against `DecisionBriefingSchema.safeParse()` ([service.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/service.ts)) before reuse.
- Zero `innerHTML` usage across all frontend modules ([dom-helpers.js](file:///Users/kishansah/Med%20Shield/public/js/dom-helpers.js)).

## AI Prompt Guard & Number Firewall
- [prompt-guard.ts](file:///Users/kishansah/Med%20Shield/src/lib/prompt-guard.ts) screens untrusted operator notes for injection patterns and wraps them in XML delimiters (`<operator_notes>`).
- [number-firewall.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/number-firewall.ts) verifies every number in an LLM response exists in the deterministic fact sheet, falling back to the next model or deterministic explainer ([fallback.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/fallback.ts)) on mismatch.
