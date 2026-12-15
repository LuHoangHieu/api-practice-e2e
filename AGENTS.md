# Project QA Automation Guardrails (`api-practice-e2e`)

Every contributor and AI agent working in this repository MUST follow these rules strictly.

## 1. Stack & Language Lock

- **Stack:** `Playwright (APIRequestContext) + TypeScript + Zod + Allure`
- **Language Lock:** Write all specs, API clients, schemas, fixtures, and helpers in **TypeScript (`strict: true`)**. Never mix plain `.js` test specs into `.ts` suites _(tooling configs such as `eslint.config.mjs` stay `.mjs`)_.
- **Context Source:** Read `.agents/qa-project-context.md` and `.agents/qa-handoff/api-practice.req.md` / `api-practice.tc.md` before modifying architecture, schemas, test cases, or CI workflows.

## 2. Preflight & Contract Verification

- **NEVER guess API payloads or response codes.** Probe live endpoints before writing assertions for `Open` `CLR-*` items.
- Remember the AutomationExercise API quirk: endpoints return `HTTP 200` with `Content-Type: text/html; charset=utf-8` and embed the effective status in `body.responseCode` (`200`, `201`, `400`, `404`, `405`). Always validate both HTTP status and `body.responseCode` via the shared API response parser.

## 3. Core SDET Standards

- **Zero Fixed Sleeps:** Never use `page.waitForTimeout(...)` or `sleep()`.
- **No Test Shortcuts:** Never commit `test.only` or `test.skip` without a tracked ticket.
- **Client vs Spec Boundaries:** API clients and helpers return parsed responses/typed data; expected business assertions (`expect(...)`) stay inside `*.spec.ts`.
- **Isolation & Data Hygiene:** Every test must be independent and safe under parallel execution (`fullyParallel`). Generate unique per-test emails (`Date.now()`, `crypto.randomUUID()`) and always delete created accounts in fixture teardown / `afterEach`.
- **Secrets & Clean Git:** Read URLs and credentials exclusively from `process.env` backed by local `.env` (never commit `.env` or generated reports).

## 4. Verification Gate (Mandatory Before Reporting Done)

Run and verify all applicable checks before concluding:

1. `npm run typecheck`
2. `npm run lint`
3. `npm run format:check`
4. `npx playwright test --list`
5. `npx playwright test <spec> --repeat-each=3` for new/edited tests
