# Problem Statement Alignment & Traceability — MedShield

MedShield directly addresses **"The Last-Mile Healthcare Crisis: Preventing Essential Medicine Stockouts Before They Happen"**.

## Requirements Traceability Matrix

| Requirement / Feature | Implementation | Tests |
| :--- | :--- | :--- |
| **1. Predictive Stockout Intelligence** (Weighted burn rate, DoS, stockout date, safety stock, urgency band) | [stockout.ts](file:///Users/kishansah/Med%20Shield/src/features/forecasting/stockout.ts), [render-sections.js](file:///Users/kishansah/Med%20Shield/public/js/render-sections.js) | [domain.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/domain.test.ts) |
| **2. Medicine Expiry Intelligence** (At-risk expiring units, wastage risk value) | [expiry.ts](file:///Users/kishansah/Med%20Shield/src/features/forecasting/expiry.ts), [render-sections.js](file:///Users/kishansah/Med%20Shield/public/js/render-sections.js) | [domain.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/domain.test.ts) |
| **3. Smart Resource Redistribution** (FEFO matching, safety buffers, shelf-life, distance & cold-chain constraints) | [matcher.ts](file:///Users/kishansah/Med%20Shield/src/features/redistribution/matcher.ts), [match-helpers.ts](file:///Users/kishansah/Med%20Shield/src/features/redistribution/match-helpers.ts) | [domain.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/domain.test.ts) |
| **4. Intelligent Procurement Planning** (`(LeadTimeDemand + SafetyBuffer) - (CurrentStock + IncomingTransfers)`) | [planner.ts](file:///Users/kishansah/Med%20Shield/src/features/procurement/planner.ts) | [domain.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/domain.test.ts) |
| **5. AI Decision Intelligence** (LLM + Number Firewall + deterministic fallback) | [service.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/service.ts), [number-firewall.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/number-firewall.ts), [fallback.ts](file:///Users/kishansah/Med%20Shield/src/features/assistant/fallback.ts) | [domain.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/domain.test.ts) |
| **Brief Scenario (Facilities A, B, C; Medicines X, Y, Z)** | [preset-brief.ts](file:///Users/kishansah/Med%20Shield/src/config/preset-brief.ts) | [domain.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/domain.test.ts), [routes.test.ts](file:///Users/kishansah/Med%20Shield/test/security/routes.test.ts) |
| **Additional Presets & Interactive Simulator** | [preset-scenarios.ts](file:///Users/kishansah/Med%20Shield/src/config/preset-scenarios.ts), [simulator.js](file:///Users/kishansah/Med%20Shield/public/js/simulator.js) | [frontend.test.ts](file:///Users/kishansah/Med%20Shield/test/unit/frontend.test.ts), [ui-and-contrast.test.ts](file:///Users/kishansah/Med%20Shield/test/a11y/ui-and-contrast.test.ts) |
| **Expandable "How this was calculated" Disclosures** | [dom-helpers.js](file:///Users/kishansah/Med%20Shield/public/js/dom-helpers.js), [render-sections.js](file:///Users/kishansah/Med%20Shield/public/js/render-sections.js) | [ui-and-contrast.test.ts](file:///Users/kishansah/Med%20Shield/test/a11y/ui-and-contrast.test.ts) |
