import { expect, test } from '@playwright/test';

test.describe('sin conexión', () => {
  test('después de abrirlo una vez se juega sin conexión', async ({ page, context }) => {
    // El service worker de WebKit en Playwright no es el de Safari: se prueba en Chromium
    // y en el iPad de verdad (docs/IPAD_CHECKLIST.md).
    test.skip(test.info().project.name !== 'chromium-escritorio', 'service worker en Chromium');
    await page.goto('/?mapa=prueba');
    const body = page.locator('body');
    await expect(body).toHaveAttribute('data-offline', 'lista', { timeout: 30_000 });
    await expect(page.getByText('funciona sin conexión')).toBeVisible();

    await context.setOffline(true);
    await page.reload();
    await expect(body).toHaveAttribute('data-offline', 'lista');
    await page.getByRole('button', { name: 'Toca para empezar' }).click();
    await expect(body).toHaveAttribute('data-scene', 'partida');
    await expect(page.locator('#game')).toHaveAttribute('data-map', 'prueba');
    await expect(page.getByRole('status', { name: 'Recursos' })).toBeVisible();
    // La interfaz no cambia: el aviso de "sin conexión" solo sale en la portada.
    await expect(page.getByText('funciona sin conexión')).toBeHidden();
    await context.setOffline(false);
  });
});
