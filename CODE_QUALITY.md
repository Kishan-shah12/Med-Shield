# Code Quality — MedShield

MedShield enforces strict static analysis, modular architecture, and automated convention checks via `npm run check`.

## Static Analysis & Type Safety
- **TypeScript (`tsconfig.json`)**: `strict: true`, `noUncheckedIndexedAccess: true`, `noPropertyAccessFromIndexSignature: true`, `checkJs: true` covering both backend TypeScript (`src/`, `api/`) and frontend ES modules (`public/js/`).
- **ESLint (`eslint.config.js`)**: `typescript-eslint` `strictTypeChecked` with `--max-warnings 0` and `noInlineConfig: true`.
  - Banned: `as` type assertions (`consistent-type-assertions: never`), `any` (`no-explicit-any`), non-null assertions (`no-non-null-assertion`), and `console` outside `src/lib/logger.ts`.
  - Complexity & size bounds: `max-lines: 120`, `max-lines-per-function: 30`, `complexity: 8`, `max-depth: 3`, `max-params: 3`.
- **Prettier (`.prettierrc.json`)**: Enforced via `npm run format:check`.

## Automated Convention & Layer Tests
- Verified in [architecture.test.ts](file:///Users/kishansah/Med%20Shield/test/conventions/architecture.test.ts):
  - Every `.ts` and `.js` source file begins with a `@file` JSDoc header.
  - Every exported symbol has a preceding doc comment.
  - Strict 8-layer dependency hierarchy (`config` -> `lib` -> `middleware` -> `inventory`/`forecasting` -> `redistribution`/`procurement` -> `assistant` -> `app`/`plan-builder` -> `index`/`api/index`), with zero sideways imports between `inventory` and `forecasting`.
