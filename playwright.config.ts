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
  // En CI, un solo proceso con WebGL por software y máquinas que van del simple al doble de
  // lentas de una vez a otra (la misma tanda: 14 o 25 minutos): las pruebas que abren el
  // editor y una partida pasaban de 30 s en las lentas. Las esperas de cada comprobación
  // siguen siendo las mismas, así que un fallo de verdad falla igual de rápido.
  timeout: process.env.CI ? 60_000 : 30_000,
  // Un solo proceso en CI: con el repositorio público las máquinas tienen 4 núcleos y
  // Playwright abría 2 a la vez; con WebGL por software se frenan entre sí y las pruebas
  // que esperan un tiempo de partida (entrenar, el doble toque de un grupo) no llegaban.
  workers: process.env.CI ? 1 : undefined,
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
