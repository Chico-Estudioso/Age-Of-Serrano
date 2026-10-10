import { defineConfig, devices } from '@playwright/test';

// iPad 10.ª generación en horizontal (820 x 1180 puntos CSS, pantalla x2).
// Playwright no trae ese perfil: partimos del iPad (gen 7) y ajustamos la ventana.
const ipad10Landscape = {
  ...devices['iPad (gen 7) landscape'],
  viewport: { width: 1180, height: 820 },
  screen: { width: 1180, height: 820 },
  deviceScaleFactor: 2,
  isMobile: true,
  hasTouch: true,
};

export default defineConfig({
  testDir: 'e2e',
  fullyParallel: true,
  forbidOnly: !!process.env.CI,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  use: {
    baseURL: 'http://localhost:4173',
    trace: 'retain-on-failure',
    screenshot: 'only-on-failure',
  },
  projects: [
    { name: 'chromium-escritorio', use: { ...devices['Desktop Chrome'] } },
    { name: 'webkit-ipad', use: ipad10Landscape },
  ],
  webServer: {
    command: 'npm run build && npm run preview',
    url: 'http://localhost:4173',
    reuseExistingServer: !process.env.CI,
    timeout: 120_000,
  },
});
