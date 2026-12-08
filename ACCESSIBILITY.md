# Accessibility (WCAG 2.2 AA) — MedShield

## Design Tokens & Contrast Verification
- Light and Dark themes are defined in [tokens.css](file:///Users/kishansah/Med%20Shield/public/css/tokens.css) and toggled via a persistent `aria-pressed` button in [theme.js](file:///Users/kishansah/Med%20Shield/public/js/theme.js).
- [ui-and-contrast.test.ts](file:///Users/kishansah/Med%20Shield/test/a11y/ui-and-contrast.test.ts) programmatically computes relative luminance and asserts $\ge 4.5:1$ contrast for all text/badge pairs and $\ge 3.0:1$ for UI borders, badge borders (`critical-border`, `warning-border`, `watch-border`, `healthy-border` against `bg-surface`/`bg-muted`), and focus rings in both themes.

## Semantic Structure, Keyboard & Screen Reader Support
- Skip link to `<main>`, `<nav aria-label="Sections of your supply plan">` jump navigation to all 5 core sections (`tabindex="-1"` headings), single `<h1>`, strict `<h2>`/`<h3>` hierarchy, `<fieldset>`/`<legend>`, and data tables with `<caption>`, `scope="col"`, and `scope="row"`.
- Persistent hint text (`#notes-hint` via `aria-describedby`, zero `placeholder` reliance) on optional operator notes.
- Focus remains at the top of the document on initial load and moves to `#error-summary` (`role="alert"`, `tabindex="-1"`) on validation failure or `#kpi-heading` (`tabindex="-1"`) on user-initiated simulation ([plan-runner.js](file:///Users/kishansah/Med%20Shield/public/js/plan-runner.js), [main.js](file:///Users/kishansah/Med%20Shield/public/js/main.js)).
- Loading state sets `aria-disabled="true"` (preserving keyboard focus) and announces status via `aria-live="polite"`.
- Every expandable `<details>` disclosure has a unique context-specific `aria-label` ([dom-helpers.js](file:///Users/kishansah/Med%20Shield/public/js/dom-helpers.js)).
- 3px `:focus-visible` outlines, $\ge 48\text{px}$ interactive targets, `prefers-reduced-motion: reduce`, and `forced-colors: active` rules in [base.css](file:///Users/kishansah/Med%20Shield/public/css/base.css).
- Urgency badges pair color with distinct text and symbols (`! Critical`, `▲ Warning`, `● Watch`, `✓ Healthy`).
- `axe-core` automated checks pass with 0 violations in both Light and Dark themes, backed by a negative-control test proving `axe-core` detects broken DOM.
