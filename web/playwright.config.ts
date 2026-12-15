import { defineConfig, devices } from '@playwright/test';

const isCI = !!process.env['CI'];
// `npm run e2e:full` sets E2E_FULL: it runs only the @full specs against a running docker compose stack.
const isFull = !!process.env['E2E_FULL'];
// `npm run e2e:container` sets E2E_CONTAINER: it runs the container specs (CSP, headers) against the built web image.
const isContainer = !!process.env['E2E_CONTAINER'];

export default defineConfig({
  testDir: './e2e',
  fullyParallel: true,
  forbidOnly: isCI,
  retries: isCI ? 2 : 0,
  // CI also writes the HTML report (web/playwright-report), uploaded as an artifact when a run fails.
  reporter: isCI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4200',
    trace: 'on-first-retry',
    // Evidence for failures only: the HTML report (CI artifact) shows the page as the test left it.
    screenshot: 'only-on-failure',
  },
  // The full project exists only when E2E_FULL is set, so no other way of running Playwright picks it up.
  projects: isFull
    ? [
        {
          name: 'full',
          testDir: './e2e/full',
          grep: /@full/,
          // The flow writes data (prices, stock, an order), so a retry would run against a changed stack.
          retries: 0,
          use: { ...devices['Desktop Chrome'], baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:8080' },
        },
      ]
    : isContainer
      ? [
          {
            name: 'container',
            testDir: './e2e/container',
            use: { ...devices['Desktop Chrome'], baseURL: process.env['E2E_BASE_URL'] ?? 'http://localhost:8080' },
          },
        ]
      : [
          { name: 'desktop', testIgnore: /(full|container)\//, use: { ...devices['Desktop Chrome'] } },
          { name: 'mobile', testIgnore: /(full|container)\//, use: { ...devices['Pixel 7'] } },
        ],
  // The default run mocks the API and serves the app with ng serve; the full run uses the compose stack instead.
  ...(isFull || isContainer
    ? {}
    : {
        webServer: {
          command: 'npm start',
          url: 'http://localhost:4200',
          reuseExistingServer: !isCI,
          timeout: 180_000,
        },
      }),
});
