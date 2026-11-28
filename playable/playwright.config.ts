import { defineConfig } from '@playwright/test';

export default defineConfig({
  testDir: 'e2e',
  timeout: 120_000,
  workers: 1,
  reporter: 'list',
  use: { channel: 'chrome', headless: true, viewport: { width: 390, height: 844 }, deviceScaleFactor: 2 },
});
