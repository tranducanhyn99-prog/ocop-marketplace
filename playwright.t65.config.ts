import { defineConfig } from '@playwright/test';
import base from './playwright.config';

const port = Number(process.env.PLAYWRIGHT_PORT || 35965);
export default defineConfig({
  ...base,
  webServer: {
    command: `node --require ./tests/support/t65-oauth-clock.cjs node_modules/next/dist/bin/next start --hostname 127.0.0.1 --port ${port}`,
    url: `http://127.0.0.1:${port}`,
    reuseExistingServer: false,
    env: { GOOGLE_CLIENT_ID: 't65-test-client', GOOGLE_CLIENT_SECRET: 't65-test-secret', GOOGLE_REDIRECT_URI: `http://127.0.0.1:${port}/api/google` },
  },
});
