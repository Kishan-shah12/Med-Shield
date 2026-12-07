# Efficiency — MedShield

## Split Deterministic vs. AI Routes
- `POST /api/supply-plan` ([app.ts](file:///Users/kishansah/Med%20Shield/src/app.ts)) executes deterministic forecasting, FEFO redistribution, and procurement planning synchronously without waiting for LLM inference.
- `POST /api/decision-intelligence` runs asynchronously after the deterministic tables and cards have already rendered in [plan-runner.js](file:///Users/kishansah/Med%20Shield/public/js/plan-runner.js).

## Timeouts, Token Budgets & Content-Addressed Caching
- [timeout.ts](file:///Users/kishansah/Med%20Shield/src/lib/timeout.ts) enforces an `AbortSignal` deadline (`LIMITS.aiTimeoutMs = 12000`).
- [service.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/service.ts) caps LLM attempts at `LIMITS.aiMaxAttempts = 2`, prompt budget at `LIMITS.aiMaxTokens = 500`, and caches briefings by canonical SHA-256 content key ([content-key.ts](file:///Users/kishansah/Med%20Shield/src/lib/content-key.ts), [cache.ts](file:///Users/kishansah/Med%20Shield/src/lib/cache.ts)).

## Frontend Asset Budget
- Zero external CDNs, zero third-party fonts, zero raster images, and modular CSS/ES modules.
- Automated test in [architecture.test.ts](file:///Users/kishansah/Med%20Shield/test/conventions/architecture.test.ts) asserts total gzipped `public/` payload is strictly under `30 KB`.
