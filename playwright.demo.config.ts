import { defineConfig, devices } from '@playwright/test';
import { demoDatabaseUrl } from './scripts/demo-p0-guard';

demoDatabaseUrl(process.env);
const port = Number(process.env.PLAYWRIGHT_PORT || '35444');
const baseURL = `http://127.0.0.1:${port}`;
export default defineConfig({
  testDir: './tests/demo-e2e',
  // Scenario tests reset the shared demo database.
  workers: 1,
  use: { baseURL, trace: 'retain-on-failure', launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } },
  projects: [
    {name: 'desktop', use: {...devices['Desktop Chrome']}},
    {name: 'mobile', use: {...devices['Pixel 7']}},
  ],
  webServer: process.env.MV_P0_EXTERNAL === '1' ? undefined : { command: `npm run start -- --hostname 127.0.0.1 --port ${port}`, url: baseURL, reuseExistingServer: false, env: {MV_DEMO_OTP: '1', MV_PUBLIC_ORIGIN: baseURL} },
});
