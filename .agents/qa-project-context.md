# QA Project Context

- **Project Name:** `api-practice-e2e`
- **Updated At:** `2026-12-15`
- **Maturity Level:** `team-ready`

## Stack & Runtime Lock

- **Automation Stack:** `Playwright API + TypeScript + Zod`
- **Language Lock:** `TypeScript (strict: true)` _(do not mix `.js` and `.ts` specs)_
- **Node.js Baseline:** `v22 LTS` (`.nvmrc` pinned)
- **Primary Reporter:** `Playwright HTML + Allure Report (allure-playwright)`
- **CI/CD Target:** `GitHub Actions`

## Target Application & Environment

- **Web / API Base URL:** `https://automationexercise.com`
- **Auth Strategy:** `Stateless email/password form parameters on verifyLogin / updateAccount / deleteAccount`
- **Test Data Strategy:** `Dynamic unique worker-scoped emails + fixture/afterEach cleanup`

## Canonical Commands

- **Install:** `npm ci`
- **Typecheck:** `npm run typecheck`
- **Lint:** `npm run lint`
- **Run Smoke:** `npm run test:smoke`
- **Run Full Suite:** `npm test`
- **Open Report:** `npm run report` / `npm run report:allure:open`

## Completed Milestones

- `[x]` Milestone 1: Preflight & Stack Discovery
- `[x]` Milestone 2: Initialize & Project Hygiene
- `[x]` Milestone 3: Core Architecture & Auth/Data Strategy
- `[x]` Milestone 4: Runnable Suites, Edge Cases & Anti-Flake Check
- `[x]` Milestone 5: Reporting & CI/CD Pipeline
- `[x]` Milestone 6: Final Audit & Portfolio Readiness
