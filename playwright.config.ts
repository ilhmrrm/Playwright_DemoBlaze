import { existsSync } from 'node:fs';
import { loadEnvFile } from 'node:process';
import { defineConfig, devices } from '@playwright/test';

if (existsSync('.env')) {
  delete process.env.USERNAME;
  delete process.env.PASSWORD;
  loadEnvFile('.env');
}

export default defineConfig({
  testDir: './tests',
  timeout: 60000,
  expect: {
    timeout: 15000,
  },
  fullyParallel: false,
  forbidOnly: !process.env.CI,
  retries: 1,
  workers: 1,
  reporter: [
    ['html'],
    ['list'],
    ['./pages/reports/pdf-per-tc-reporter.ts'],
    ['./pages/reports/txt-log-reporter.ts'],
  ],
  use: {
    headless: false,
    baseURL: 'https://www.demoblaze.com',
    trace: 'on-first-retry',
    screenshot: 'on',
  },
  projects: [
    {
      name: 'chromium',
      use: {
        ...devices['Desktop Chrome'],
        viewport: null,
        deviceScaleFactor: undefined,
        launchOptions: {
          args: ['--start-maximized'],
        },
      },
    },
  ],
});
