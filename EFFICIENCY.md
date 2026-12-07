# Efficiency — MedShield

## Split Deterministic vs. AI Routes
- `POST /api/supply-plan` ([app.ts](file:///Users/kishansah/Med%20Shield/src/app.ts)) executes deterministic forecasting, FEFO redistribution, and procurement planning synchronously without waiting for LLM inference.
- `POST /api/decision-intelligence` runs asynchronously after deterministic tables and cards have rendered in [plan-runner.js](file:///Users/kishansah/Med%20Shield/public/js/plan-runner.js).

## Timeouts, Token Budgets & Content-Addressed Caching
- [timeout.ts](file:///Users/kishansah/Med%20Shield/src/lib/timeout.ts) enforces an `AbortSignal` deadline (`LIMITS.aiTimeoutMs = 12000`).
- [service.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/service.ts) caps LLM attempts at `LIMITS.aiMaxAttempts = 2`, prompt budget at `LIMITS.aiMaxTokens = 500`, and caches briefings by canonical SHA-256 content key ([content-key.ts](file:///Users/kishansah/Med%20Shield/src/lib/content-key.ts), [cache.ts](file:///Users/kishansah/Med%20Shield/src/lib/cache.ts), `maxEntries = 128`, `ttlMs = 300000`).

## Measured Frontend Asset Budget (`npm run build`)
- Zero external CDNs, zero third-party fonts, zero raster images (inline SVG only).
- Measured across all `13` files in `public/`:
  - **Raw size**: `43,105` bytes
  - **Gzip-9 size**: `13,080` bytes (budget: `< 30,720` bytes, enforced by [architecture.test.ts](file:///Users/kishansah/Med%20Shield/test/conventions/architecture.test.ts))
