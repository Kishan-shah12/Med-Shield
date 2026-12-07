<div align="center">

# 🛡️ MedShield — Last-Mile Medicine Supply Intelligence

**Preventing Essential Medicine Stockouts and Expiry Waste Before They Happen**

[![TypeScript](https://img.shields.io/badge/TypeScript-5.8-3178C6?style=for-the-badge&logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Hono](https://img.shields.io/badge/Hono-4.7-E36002?style=for-the-badge&logo=hono&logoColor=white)](https://hono.dev/)
[![Zod](https://img.shields.io/badge/Zod-3.24-3E67B1?style=for-the-badge&logo=zod&logoColor=white)](https://zod.dev/)
[![Vitest](https://img.shields.io/badge/Vitest-100%25_Coverage-6E9F18?style=for-the-badge&logo=vitest&logoColor=white)](https://vitest.dev/)
[![WCAG 2.2 AA](https://img.shields.io/badge/Accessibility-WCAG_2.2_AA-0F766E?style=for-the-badge&logo=w3c&logoColor=white)](./ACCESSIBILITY.md)

</div>

---

## 🌍 The Problem

Last-mile clinics and rural health posts routinely face a dual crisis: **life-saving medicines run out at high-demand facilities** while **identical batches expire unused at nearby hubs**. Without predictive visibility, local safety buffers, and cold-chain-aware transfer planning, healthcare networks suffer preventable stockouts and costly wastage.

**MedShield** turns raw inventory records, daily consumption history, batch expiry windows, vendor lead times, and transport constraints into **deterministic, auditable supply-chain actions** paired with **AI-assisted decision briefings**.

---

## ✨ Core Intelligence Modules

| Module | What It Computes | Key Output |
| :--- | :--- | :--- |
| **1. Predictive Stockout Intelligence** | Exponentially weighted daily burn rate, Days of Stock Remaining (DoS), safety stock threshold, and stockout date | Urgency bands: `! Critical`, `▲ Warning`, `● Watch`, `✓ Healthy` |
| **2. Medicine Expiry Intelligence** | Projected local consumption before batch expiry vs. current stock | **At-Risk Expiring Units** and **Wastage Risk Value ($)** |
| **3. Smart Resource Redistribution** | FEFO (First-Expired, First-Out) donor-to-recipient matching respecting safety buffers, shelf-life, distance, and cold-chain limits | Actionable **Transfer Proposals** with coverage gained & expiry saved |
| **4. Intelligent Procurement Planning** | `(Expected Lead-Time Demand + Safety Buffer) - (Current Stock + Incoming Transfers)` | Exact **Purchase Order** quantities & estimated cost |
| **5. AI Decision Intelligence** | Grounded executive summary with XML prompt isolation and a **Number Firewall** | Narrative briefing with deterministic rule-engine fallback |

> [!TIP]
> Every recommendation card includes an expandable **"How this was calculated"** disclosure showing the exact formula and assumptions behind the numbers.

---

## 🧰 Tech Stack & Tooling

### Backend & Runtime
| Technology | Icon | Role & How It Is Used in MedShield |
| :--- | :---: | :--- |
| **TypeScript** | ![TypeScript](https://img.shields.io/badge/-TypeScript-3178C6?style=flat-square&logo=typescript&logoColor=white) | Strict static typing (`strict`, `noUncheckedIndexedAccess`, `checkJs`) across all backend modules (`src/`) and frontend ES modules (`public/js/`), with type assertions (`as`) and `any` banned. |
| **Hono** | ![Hono](https://img.shields.io/badge/-Hono-E36002?style=flat-square&logo=hono&logoColor=white) | Ultra-lightweight Web Fetch API router powering `/api/health`, `/api/presets`, `/api/supply-plan`, and `/api/decision-intelligence`, plus security middleware. |
| **Zod** | ![Zod](https://img.shields.io/badge/-Zod-3E67B1?style=flat-square&logo=zod&logoColor=white) | Runtime schema validation (`.strict()`) on all incoming facility, medicine, inventory, and transport route payloads to reject malformed or unknown fields. |
| **Node.js** | ![Node.js](https://img.shields.io/badge/-Node.js_22-339933?style=flat-square&logo=nodedotjs&logoColor=white) | Local HTTP composition root (`src/index.ts`) using native Web Crypto (`SHA-256`) for content-addressed caching and built-in `--experimental-strip-types`. |

### Frontend (Zero-Dependency Web Standards)
| Technology | Icon | Role & How It Is Used in MedShield |
| :--- | :---: | :--- |
| **HTML5** | ![HTML5](https://img.shields.io/badge/-HTML5-E34F26?style=flat-square&logo=html5&logoColor=white) | Semantic landmarks (`<header>`, `<main>`, `<section>`), skip links, `<fieldset>`/`<legend>`, accessible tables (`<caption>`, `scope`), and `<details>` formula disclosures. |
| **CSS3** | ![CSS3](https://img.shields.io/badge/-CSS3-1572B6?style=flat-square&logo=css3&logoColor=white) | Modular design tokens (`tokens.css`, `base.css`, `layout.css`) supporting Light/Dark themes, 3px `:focus-visible` rings, `48px` targets, `prefers-reduced-motion`, and `forced-colors`. |
| **ES Modules** | ![JavaScript](https://img.shields.io/badge/-ES_Modules-F7DF1E?style=flat-square&logo=javascript&logoColor=black) | Native browser modules (`public/js/`) typed via JSDoc `checkJs` with zero bundlers, zero `innerHTML` (XSS-safe `textContent`/`createElement`), and `< 30 KB` total gzipped payload. |

### Quality, Testing & Accessibility
| Technology | Icon | Role & How It Is Used in MedShield |
| :--- | :---: | :--- |
| **Vitest** | ![Vitest](https://img.shields.io/badge/-Vitest-6E9F18?style=flat-square&logo=vitest&logoColor=white) | Fast test runner executing unit, route-security, architecture-convention, contrast-math, and UI tests. |
| **Istanbul** | ![Istanbul](https://img.shields.io/badge/-Istanbul-CC0000?style=flat-square&logo=istanbul&logoColor=white) | Enforces mandatory **100% coverage thresholds** (`statements`, `branches`, `functions`, `lines`) across backend and frontend code. |
| **jsdom** | ![jsdom](https://img.shields.io/badge/-jsdom-5A29E4?style=flat-square&logo=testinglibrary&logoColor=white) | Headless DOM environment for testing interactive preset switching, inventory editing, theme persistence, and `role="alert"` error summaries. |
| **axe-core** | ![axe-core](https://img.shields.io/badge/-axe--core-005A9C?style=flat-square&logo=deque&logoColor=white) | Automated WCAG 2.2 AA auditing across Light/Dark themes and UI states, backed by a negative-control test. |
| **ESLint** | ![ESLint](https://img.shields.io/badge/-ESLint-4B32C3?style=flat-square&logo=eslint&logoColor=white) | Enforces `strictTypeChecked` with `--max-warnings 0`, `noInlineConfig`, complexity (`<= 8`), depth (`<= 3`), params (`<= 3`), and file/function size limits. |
| **Prettier** | ![Prettier](https://img.shields.io/badge/-Prettier-F7B93E?style=flat-square&logo=prettier&logoColor=black) | Enforces consistent formatting across all `.ts`, `.js`, `.css`, and `.html` files. |

---

## 🏗️ Layered Architecture

MedShield follows a strict 8-layer **Ports & Adapters** hierarchy verified by automated import tests in [test/conventions/architecture.test.ts](./test/conventions/architecture.test.ts):

```text
Layer 7: src/index.ts, api/index.ts          (Composition roots)
Layer 6: src/app.ts, src/plan-builder.ts     (Hono routing & pipeline orchestration)
Layer 5: src/features/assistant/             (AI Decision Intelligence & Number Firewall)
Layer 4: src/features/redistribution/, procurement/
Layer 3: src/features/inventory/, forecasting/ (No sideways imports between them)
Layer 2: src/middleware/                     (Admission Gate, rate limiter, headers, errors)
Layer 1: src/lib/                            (Clock, TTL cache, logger, timeout, SHA-256, prompt guard)
Layer 0: src/config/                         (Constants, thresholds, built-in simulation presets)
```

---

## 🚀 Getting Started

### Prerequisites
- **Node.js 22+** and **npm**

### Install & Run Locally
```sh
npm install
npm run dev
```
Open `http://localhost:3000` in your browser. The app loads the **Brief Baseline (Facilities A, B, C; Medicines X, Y, Z)** preset automatically and lets you switch scenarios (**Rural Clinic Outbreak**, **Cold-Chain Insulin Crunch**) or edit stock, burn rates, and expiry windows live.

### Run Full Verification Gate
```sh
npm run check
```
This runs `typecheck`, `lint`, `format:check`, and `test:coverage` (100% statements, branches, functions, and lines).

---

## 📚 Engineering Documentation

- [CODE_QUALITY.md](./CODE_QUALITY.md) — TypeScript, ESLint, JSDoc, and layer-isolation standards
- [SECURITY.md](./SECURITY.md) — Admission Gate (`415`/`403`/`413`/`429`), Zod `.strict()`, CSP, Prompt Guard, and Number Firewall
- [EFFICIENCY.md](./EFFICIENCY.md) — Split routes, `AbortSignal` deadlines, SHA-256 caching, and `< 30 KB` asset budget
- [TESTING.md](./TESTING.md) — Hermetic domain math, Liskov contracts, route refusals, and 100% coverage
- [ACCESSIBILITY.md](./ACCESSIBILITY.md) — WCAG 2.2 AA contrast math, `axe-core` suite, keyboard & screen-reader support
- [PROBLEM_ALIGNMENT.md](./PROBLEM_ALIGNMENT.md) — Full requirements traceability matrix

---

## 👤 Author & Owner

- **Owner & Author:** **Kishan Sah**
- **Repository:** [Kishan-shah12/Med-Shield](https://github.com/Kishan-shah12/Med-Shield)
