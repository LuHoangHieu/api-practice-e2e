# api-practice-e2e

Automated **Playwright API + TypeScript (`strict: true`) + Zod** test suite for [AutomationExercise Public APIs](https://automationexercise.com/api_list).

## 1. Tech Stack & Scope

- **Framework / Runner:** Playwright (`APIRequestContext`)
- **Language:** TypeScript (`strict: true`)
- **Schema Validation:** Zod
- **Primary Reporting:** Playwright HTML Report + **Allure Report** (`allure-playwright` + Node-native `allure` CLI)
- **Target Under Test:** `https://automationexercise.com` (configurable via `API_BASE_URL` in `.env`)
- **CI/CD:** GitHub Actions (`.github/workflows/api-tests.yml`)

### Architecture Highlights

- **Dual-Status Response Parser (`src/api/response-parser.ts`):** Handles AutomationExercise's quirk of returning `HTTP 200` with `Content-Type: text/html` and an embedded `responseCode` inside the JSON body (`201`, `400`, `404`, `405`).
- **3-Layer Separation:** Transport & Zod contract schemas (`src/api/`, `src/schemas/`), dynamic data & auto-cleanup fixtures (`src/data/`, `tests/fixtures/`), and domain-grouped specs (`tests/api/`, `tests/unit/`).

## 2. Prerequisites

- **Node.js:** `>= 20 LTS` (recommended: `v22` via `.nvmrc`)
- **Package Manager:** `npm` (uses `npm ci` cleanly with committed `package-lock.json`)
- **Allure Report:** Uses Node-native `allure` CLI (v3, no Java required)

## 3. Quick Start

```bash
git clone https://github.com/LuHoangHieu/api-practice-e2e.git
cd api-practice-e2e
npm ci
```

Create your local `.env` from `.env.example` (never commit `.env`):

- **macOS / Linux / Git Bash:**
  ```bash
  cp .env.example .env
  ```
- **Windows PowerShell:**
  ```powershell
  Copy-Item .env.example .env
  ```

## 4. Project Structure

```text
api-practice-e2e/
├── .github/workflows/       # CI pipelines
├── .agents/                 # Project context & QA handoff docs (.req.md, .tc.md)
├── src/
│   ├── api/                 # ApiClient & dual-status text/html response parser
│   ├── data/                # Dynamic user factory & test data builders
│   ├── schemas/             # Zod runtime validation schemas
│   └── utils/               # Pure unit helpers (e.g. price parser)
├── tests/
│   ├── api/                 # API specs grouped by domain (catalog, auth, account)
│   ├── fixtures/            # Playwright custom fixtures (apiClient, auto-cleanup)
│   └── unit/                # Fast pure unit tests
├── .env.example             # Safe env placeholder variables
├── .gitignore
├── .nvmrc
├── .prettierrc.json
├── AGENTS.md                # AI engineering guardrails for this repo
├── eslint.config.mjs
├── package.json
├── playwright.config.ts
└── tsconfig.json
```

## 5. Running Tests

| Goal                     | Command                   |
| :----------------------- | :------------------------ |
| Typecheck                | `npm run typecheck`       |
| Lint                     | `npm run lint`            |
| Formatting check         | `npm run format:check`    |
| Auto-format              | `npm run format`          |
| List discovered tests    | `npm run test:list`       |
| Run full suite           | `npm test`                |
| Run API suite only       | `npm run test:api`        |
| Run Unit suite only      | `npm run test:unit`       |
| Run `@smoke` subset      | `npm run test:smoke`      |
| Run `@regression` subset | `npm run test:regression` |

## 6. Reports & Failure Diagnostics

- **Playwright HTML Report:** `npm run report`
- **Allure Report:**
  ```bash
  npm run report:allure
  npm run report:allure:open
  ```
- Generated reports and debug artifacts live in git-ignored directories (`playwright-report/`, `test-results/`, `allure-results/`, `allure-report/`).

## 7. Engineering Rules & CI/CD

All contributors and AI assistants must follow [AGENTS.md](./AGENTS.md) before opening a PR.
