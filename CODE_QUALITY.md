# Code Quality — MedShield

MedShield enforces strict static analysis, modular SOLID architecture, and automated convention checks via `npm run check`.

## Static Analysis & Type Safety
- **TypeScript ([tsconfig.json](file:///Users/kishansah/Med%20Shield/tsconfig.json))**: `strict: true`, `noUncheckedIndexedAccess: true`, `noPropertyAccessFromIndexSignature: true`, `checkJs: true` covering both backend TypeScript (`src/`, `api/`, `scripts/`) and frontend ES modules (`public/js/`), with zero JSDoc `@type` assertions in frontend modules (using runtime type guards from [validate.js](file:///Users/kishansah/Med%20Shield/public/js/validate.js)).
- **ESLint ([eslint.config.js](file:///Users/kishansah/Med%20Shield/eslint.config.js))**: `typescript-eslint` `strictTypeChecked` with `--max-warnings 0` and `noInlineConfig: true`.
  - Banned: `as` type assertions (`consistent-type-assertions: never`), `any` (`no-explicit-any`), non-null assertions (`no-non-null-assertion`), and `console` outside [logger.ts](file:///Users/kishansah/Med%20Shield/src/lib/logger.ts).
  - Complexity & size bounds: `max-lines: 120`, `max-lines-per-function: 30`, `complexity: 8`, `max-depth: 3`, `max-params: 3`.
- **Prettier ([.prettierrc.json](file:///Users/kishansah/Med%20Shield/.prettierrc.json))**: Enforced via `npm run format:check`.

## SOLID Principles & Design Patterns
- **Single Responsibility**: Each module owns one concern—stockout forecasting ([stockout.ts](file:///Users/kishansah/Med%20Shield/src/features/forecasting/stockout.ts)), expiry analysis ([expiry.ts](file:///Users/kishansah/Med%20Shield/src/features/forecasting/expiry.ts)), FEFO matching ([matcher.ts](file:///Users/kishansah/Med%20Shield/src/features/redistribution/matcher.ts)), procurement ([planner.ts](file:///Users/kishansah/Med%20Shield/src/features/procurement/planner.ts)), and Number Firewall ([number-firewall.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/number-firewall.ts)).
- **Dependency Inversion & Liskov Substitution (Ports & Adapters)**: [clock.ts](file:///Users/kishansah/Med%20Shield/src/lib/clock.ts) (`Clock`), [cache.ts](file:///Users/kishansah/Med%20Shield/src/lib/cache.ts) (`TtlCache`), [logger.ts](file:///Users/kishansah/Med%20Shield/src/lib/logger.ts) (`Logger`), and [types.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/types.ts) (`LlmPort`) define pure interfaces injected at the composition root ([app.ts](file:///Users/kishansah/Med%20Shield/src/app.ts)).
- **Chain of Responsibility**: [admission-gate.ts](file:///Users/kishansah/Med%20Shield/src/middleware/admission-gate.ts) + [rate-limiter.ts](file:///Users/kishansah/Med%20Shield/src/middleware/rate-limiter.ts) enforce sequential HTTP guards (`415` -> `403` -> `413` -> `429`).

## Strict 8-Layer Hierarchy
Verified automatically by [architecture.test.ts](file:///Users/kishansah/Med%20Shield/test/conventions/architecture.test.ts):

| Layer | Directory / Files | Allowed Dependencies |
| :---: | :--- | :--- |
| **0** | `src/config/` | None in `src/` |
| **1** | `src/lib/` | `config` |
| **2** | `src/middleware/` | `lib`, `config` |
| **3** | `src/features/inventory/`, `src/features/forecasting/` | `lib`, `config` (zero sideways imports) |
| **4** | `src/features/redistribution/`, `src/features/procurement/` | Layer 3, `lib`, `config` |
| **5** | `src/features/assistant/` | Layers 3–4, `lib`, `config` |
| **6** | [app.ts](file:///Users/kishansah/Med%20Shield/src/app.ts), [plan-builder.ts](file:///Users/kishansah/Med%20Shield/src/plan-builder.ts) | Layers 2–5, `lib`, `config` |
| **7** | [index.ts](file:///Users/kishansah/Med%20Shield/src/index.ts), [api/index.ts](file:///Users/kishansah/Med%20Shield/api/index.ts) | Layer 6, `lib`, `config` |
