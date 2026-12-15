import { defineConfig, type ReporterDescription } from '@playwright/test';
import dotenv from 'dotenv';

dotenv.config();

const isCI = !!process.env.CI;
const isGitHubActions = !!process.env.GITHUB_ACTIONS;
const apiBaseURL = process.env.API_BASE_URL ?? 'https://automationexercise.com';

const ciReporters: ReporterDescription[] = [
  ['html', { open: 'never' }],
  ['allure-playwright', { outputFolder: 'allure-results', detail: true, suiteTitle: true }],
  ['junit', { outputFile: 'test-results/junit.xml' }],
  ...(isGitHubActions ? [['github'] as const] : []),
];

const localReporters: ReporterDescription[] = [
  ['html', { open: 'on-failure' }],
  ['allure-playwright', { outputFolder: 'allure-results', detail: true, suiteTitle: true }],
  ['list'],
];

export default defineConfig({
  testDir: './tests',
  testMatch: '**/*.spec.ts',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // Cap workers at 2 locally (1 on CI) to avoid triggering 503 queue-full bursts on the public target.
  workers: isCI ? 1 : 2,
  reporter: isCI ? ciReporters : localReporters,
  use: {
    baseURL: apiBaseURL,
    trace: isCI ? 'on-first-retry' : 'retain-on-failure',
  },
  projects: [
    {
      name: 'unit',
      testMatch: /unit\/.*\.spec\.ts/,
    },
    {
      name: 'api',
      testMatch: /api\/.*\.spec\.ts/,
      use: {
        baseURL: apiBaseURL,
      },
    },
  ],
});
