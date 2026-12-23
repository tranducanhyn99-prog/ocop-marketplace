import { defineConfig, devices } from '@playwright/test';
import { demoDatabaseUrl } from './scripts/demo-p0-guard';

demoDatabaseUrl(process.env);
const baseURL = 'http://127.0.0.1:35444';
export default defineConfig({
  testDir: './tests/demo-e2e',
  use: { baseURL, trace: 'retain-on-failure', launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE } },
  projects: [
    {name: 'desktop', use: {...devices['Desktop Chrome']}},
    {name: 'mobile', use: {...devices['Pixel 7']}},
  ],
  webServer: process.env.MV_P0_EXTERNAL === '1' ? undefined : { command: 'npm run start -- --hostname 127.0.0.1 --port 35444', url: baseURL, reuseExistingServer: false, env: {MV_DEMO_OTP: '1'} },
});
