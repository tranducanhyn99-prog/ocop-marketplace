import { defineConfig, devices } from '@playwright/test';
import { config } from 'dotenv';

const localTest = config({ path: '.env.test.local', processEnv: {}, quiet: true }).parsed;
process.env.TEST_DATABASE_URL ??= localTest?.DATABASE_URL ?? '';
process.env.DATABASE_URL ??= process.env.TEST_DATABASE_URL;

const baseURL = 'http://127.0.0.1:3100';

export default defineConfig({
  testDir: './tests/e2e',
  use: {
    baseURL,
    trace: 'retain-on-failure',
    video: process.env.MV_CAPTURE_VIDEO === '1' ? 'on' : 'off',
    launchOptions: { executablePath: process.env.PLAYWRIGHT_CHROMIUM_EXECUTABLE },
  },
  projects: [
    { name: 'desktop', use: { ...devices['Desktop Chrome'] } },
    { name: 'mobile', use: { ...devices['Pixel 7'] } },
  ],
  webServer: {
    command: 'npm run start -- --hostname 127.0.0.1 --port 3100',
    env: { MV_DEMO_OTP: '1' },
    url: baseURL,
  },
});
