import { defineConfig, devices } from '@playwright/test';
import { config } from 'dotenv';

const localTest = config({ path: '.env.test.local', processEnv: {}, quiet: true }).parsed;
process.env.TEST_DATABASE_URL ??= localTest?.DATABASE_URL ?? '';
process.env.DATABASE_URL ??= process.env.TEST_DATABASE_URL;

const port = process.env.PLAYWRIGHT_PORT || '3100';
const baseURL = `http://127.0.0.1:${port}`;

export default defineConfig({
  testDir: './tests/e2e',
  testIgnore: 'residual-t65.spec.ts',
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
    command: `npm run start -- --hostname 127.0.0.1 --port ${port}`,
    env: { IMAGE_STORAGE: 'local', MV_DEMO_OTP: '1', MV_PUBLIC_ORIGIN: baseURL },
    url: baseURL,
  },
});
