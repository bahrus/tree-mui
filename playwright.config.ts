import { PlaywrightTestConfig, devices } from '@playwright/test';
import { existsSync } from 'node:fs';

/**
 * Chrome Canary, where it's installed: the native menu elements, which
 * tm-menu styles, aren't in Playwright's Chromium yet.  Only the menu tests
 * run there; elsewhere they skip.
 */
const canary = [
  process.env.LOCALAPPDATA && `${process.env.LOCALAPPDATA}\\Google\\Chrome SxS\\Application\\chrome.exe`,
  '/Applications/Google Chrome Canary.app/Contents/MacOS/Google Chrome Canary',
].some(path => path && existsSync(path));

const config: PlaywrightTestConfig = {
  webServer: {
    command: 'npm run serve',
    url: 'http://localhost:8000/',
    timeout: 120 * 1000,
    reuseExistingServer: !process.env.CI,
  },
  use: {
    baseURL: 'http://localhost:8000/',
  },
  projects: [
    {
      name: 'chromium',
      use: { ...devices['Desktop Chrome'] },
    },
    ...(canary ? [{
      name: 'chrome-canary',
      testMatch: /menu\.spec\.mjs/,
      use: { ...devices['Desktop Chrome'], channel: 'chrome-canary' },
    }] : []),
  ],
};
export default config;
