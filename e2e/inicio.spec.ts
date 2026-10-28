import { expect, test } from '@playwright/test';

test.describe('pantalla de inicio', () => {
  test('muestra el título y "Toca para empezar"', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('heading', { name: 'Age of Serrano' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    await expect(page.locator('#version')).toHaveText(/^v\d+\.\d+\.\d+ · /);
  });

  test('con Firebase, sale "Iniciar sesión con Google"; sin él (en el ordenador), no', async ({
    page,
  }) => {
    await page.goto('/');
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    // El servidor de los tests no es Firebase Hosting: sin inicio de sesión.
    await expect(page.locator('#account')).toBeHidden();
    // Con la configuración que serviría Firebase Hosting, el botón sale.
    await page.route('**/__/firebase/init.json', (route) =>
      route.fulfill({
        json: {
          apiKey: 'clave-de-prueba',
          authDomain: 'age-of-serrano.firebaseapp.com',
          projectId: 'age-of-serrano',
          appId: '1:1:web:1',
        },
      }),
    );
    await page.reload();
    await expect(page.getByRole('button', { name: 'Iniciar sesión con Google' })).toBeVisible();
  });

  test('al tocar arranca la partida en Valle y desbloquea el audio', async ({
    page,
    browserName,
  }) => {
    await page.goto('/');
    const start = page.getByRole('button', { name: 'Toca para empezar' });
    if (test.info().project.use.hasTouch) await start.tap();
    else await start.click();

    await expect(start).toBeHidden();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    const canvas = page.locator('#game canvas');
    await expect(canvas).toBeVisible();
    const box = await canvas.boundingBox();
    expect(box?.width).toBeGreaterThan(300);
    expect(box?.height).toBeGreaterThan(300);
    // Sin ?mapa=, el mapa grande (los demás tests usan el de prueba, de 32 x 32).
    await expect(page.locator('#game')).toHaveAttribute('data-map', 'valle');

    // El audio real en iPad se valida a mano (docs/IPAD_CHECKLIST.md).
    // En Linux sin tarjeta de sonido, WebKit puede no llegar a "running".
    const audio = page.locator('body');
    if (browserName === 'chromium') await expect(audio).toHaveAttribute('data-audio', 'running');
    else await expect(audio).toHaveAttribute('data-audio', /.+/);
  });
});

test.describe('PWA', () => {
  test('el manifiesto es válido y sus iconos existen', async ({ request }) => {
    const res = await request.get('/manifest.webmanifest');
    expect(res.ok()).toBe(true);
    const manifest = (await res.json()) as {
      name: string;
      lang: string;
      icons: { src: string; purpose?: string }[];
    };
    expect(manifest.name).toBe('Age of Serrano');
    expect(manifest.lang).toBe('es');
    expect(manifest.icons.some((i) => i.purpose === 'maskable')).toBe(true);
    for (const icon of manifest.icons) {
      expect((await request.get(`/${icon.src}`)).ok()).toBe(true);
    }
  });

  test('registra el service worker', async ({ page, browserName }) => {
    test.skip(
      browserName !== 'chromium',
      'Playwright solo inspecciona service workers en Chromium',
    );
    await page.goto('/?mapa=prueba');
    // "ready" se resuelve con el worker aún activándose: esperamos a que termine.
    const state = await page.evaluate(async () => {
      const reg = await navigator.serviceWorker.ready;
      const worker = reg.active;
      if (!worker || worker.state === 'activated') return worker?.state;
      await new Promise((resolve) => worker.addEventListener('statechange', resolve));
      return worker.state;
    });
    expect(state).toBe('activated');
  });
});

test.describe('modo de estrés', () => {
  test('?estres=300 añade 300 unidades y muestra el panel de depuración', async ({ page }) => {
    await page.goto('/?mapa=prueba&estres=300');
    const start = page.getByRole('button', { name: 'Toca para empezar' });
    if (test.info().project.use.hasTouch) await start.tap();
    else await start.click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(page.locator('#debug')).toBeVisible();
    await expect(page.locator('#debug')).toContainText('unidades 328', { timeout: 5000 });
    await expect(page.locator('#debug')).toContainText(/FPS \d+/);
  });
});
