import { expect, test } from '@playwright/test';
import { fingerDrag, startGame } from './helpers';

test.describe('HUD', () => {
  test('aparece al empezar con los recursos iniciales y la población ocupada y máxima', async ({
    page,
  }) => {
    await page.goto('/?mapa=prueba');
    await expect(page.locator('#hud')).toBeHidden();
    await startGame(page);
    const resources = page.getByRole('status', { name: 'Recursos' });
    await expect(resources).toBeVisible();
    await expect(resources.getByLabel('Oro: 100')).toBeVisible();
    await expect(resources.getByLabel('Madera: 200')).toBeVisible();
    await expect(resources.getByLabel('Comida: 200')).toBeVisible();
    await expect(resources.getByLabel('Población: 8 de 15')).toBeVisible();
  });

  test('panel de selección y botonera; el botón Parar detiene al grupo', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    const touch = !!test.info().project.use.hasTouch;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '8');

    const panel = page.getByRole('region', { name: 'Selección' });
    await expect(panel.getByText('8 unidades')).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Soldado, 5' })).toBeVisible();
    await expect(panel.getByRole('button', { name: 'Aldeano, 3' })).toBeVisible();
    const toolbar = page.getByRole('toolbar', { name: 'Órdenes' });
    const stop = toolbar.getByRole('button', { name: /Parar/ });
    await expect(stop).toBeEnabled();
    await expect(toolbar.getByRole('button', { name: /Atacar y mover/ })).toBeDisabled();

    // Orden lejos a la derecha y, mientras van, Parar.
    const x = vp.width * 0.95;
    const y = vp.height * 0.4;
    if (touch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y, { button: 'right' });
    const game = page.locator('#game');
    await expect(game).not.toHaveAttribute('data-moving', '0');
    if (touch) await stop.tap();
    else await stop.click();
    await expect(game).toHaveAttribute('data-moving', '0', { timeout: 1500 });
  });

  test('con teclado, la letra de la botonera ejecuta la orden', async ({ page }) => {
    test.skip(!!test.info().project.use.isMobile, 'El perfil de iPad no tiene teclado');
    await startGame(page);
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await page.mouse.click(vp.width * 0.95, vp.height * 0.4, { button: 'right' });
    const game = page.locator('#game');
    await expect(game).not.toHaveAttribute('data-moving', '0');
    await page.keyboard.press('s');
    await expect(game).toHaveAttribute('data-moving', '0', { timeout: 1500 });
  });

  test('tocar un tipo del panel deja solo ese tipo', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    const group = page.getByRole('button', { name: 'Soldado, 5' });
    if (test.info().project.use.hasTouch) await group.tap();
    else await group.click();
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '5');
  });
});
