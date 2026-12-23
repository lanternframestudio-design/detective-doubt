import { defineConfig } from '@playwright/test';

const PORT = 4180;
export default defineConfig({
  testDir: 'e2e', timeout: 40_000, expect: { timeout: 6_000 }, fullyParallel: true, workers: 2, retries: process.env.CI ? 1 : 0, reporter: [['list']],
  use: { baseURL: `http://localhost:${PORT}/`, channel: 'chrome', actionTimeout: 6_000, viewport: { width: 1180, height: 900 }, trace: 'retain-on-failure', acceptDownloads: true },
  // Tests run against the real production build. Run `npm run build` first.
  webServer: { command: `npx vite preview --port ${PORT} --strictPort`, port: PORT, reuseExistingServer: !process.env.CI },
});
