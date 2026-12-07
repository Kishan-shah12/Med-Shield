# Testing — MedShield

MedShield enforces **100% test coverage** (`statements`, `branches`, `functions`, `lines`) via Vitest and `@vitest/coverage-istanbul` ([vitest.config.ts](file:///Users/kishansah/Med%20Shield/vitest.config.ts)) across `src/`, `api/`, and `public/js/`.

## Test Suites
- **Domain & Utility Unit Tests** ([domain.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/domain.test.ts)): Hermetic tests using `createFixedClock` with hand-verified math for weighted burn rate, stockout dates, expiry wastage, FEFO transfers, cold-chain/distance constraints, procurement formula, and Liskov-substitutability tests for `LlmPort` adapters + Number Firewall.
- **Route & Security Tests** ([routes.test.ts](file:///Users/kishansah/Med%20Shield/test/security/routes.test.ts)): Full refusal coverage for `400`, `403`, `404`, `413` (header and streaming), `415`, `429`, and `500`, plus security headers and edge entrypoint.
- **Frontend Unit Tests** ([frontend.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/frontend.test.ts)): `jsdom` tests covering validation, error banners, theme storage fallback, preset switching, and empty states.
- **Convention & Budget Tests** ([architecture.test.ts](file:///Users/kishansah/Med%20Shield/test/conventions/architecture.test.ts)): JSDoc headers, export docs, strict layer hierarchy, and `< 30 KB` gzipped frontend budget.
- **Accessibility & Contrast Tests** ([ui-and-contrast.test.ts](file:///Users/kishansah/Med%20Shield/test/a11y/ui-and-contrast.test.ts)): Programmatic contrast math + `axe-core` + negative control.
