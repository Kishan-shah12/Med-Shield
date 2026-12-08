# Testing — MedShield

MedShield enforces **100% test coverage** (`statements`, `branches`, `functions`, `lines`) via Vitest `5.1.2` and `@vitest/coverage-istanbul` ([vitest.config.ts](file:///Users/kishansah/Med%20Shield/vitest.config.ts)) across `src/`, `api/`, and `public/js/`.

## Suite Summary (5 Test Files, 26 Tests Passing)
- **Domain & Utility Unit Tests** ([domain.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/domain.test.ts), 10 tests): Hermetic tests using `createFixedClock` with hand-verified math for weighted burn rate, stockout dates, expiry wastage, FEFO transfers, cold-chain/distance constraints, procurement formula, and Liskov-substitutability tests for `LlmPort` adapters + Number Firewall.
- **Route & Security Tests** ([routes.test.ts](file:///Users/kishansah/Med%20Shield/test/security/routes.test.ts), 6 tests): Full refusal coverage for `400`, `403`, `404`, `413` (header and streaming), `415`, `429`, and `500`, middleware ordering (`415`/`403` before `429`), bounded rate-limiter eviction, Edge origin normalization, and security headers.
- **Frontend Unit Tests** ([frontend.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/frontend.test.ts), 3 tests): `jsdom` tests covering validation, error banners, theme storage fallback, preset switching, and empty states.
- **Convention & Budget Tests** ([architecture.test.ts](file:///Users/kishansah/Med%20Shield/test/conventions/architecture.test.ts), 4 tests): JSDoc headers, export docs, strict layer hierarchy, and `< 30 KB` gzipped frontend budget.
- **Accessibility & Contrast Tests** ([ui-and-contrast.test.ts](file:///Users/kishansah/Med%20Shield/test/a11y/ui-and-contrast.test.ts), 3 tests): Programmatic contrast math, focus management, unique disclosure `aria-label` checks, `axe-core` audit, and negative control.

## Coverage Gate
- `Statements`: `100%`
- `Branches`: `100%`
- `Functions`: `100%`
- `Lines`: `100%`
