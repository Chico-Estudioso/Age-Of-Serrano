import { expect, test } from '@playwright/test';
import { fingerDrag, startGame } from './helpers';

test.describe('selección', () => {
  test('un dedo arrastrando selecciona las unidades de la caja', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    // La cámara empieza centrada en mis unidades: una caja grande alrededor del centro.
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.8);
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '8');
  });

  test('con ratón: caja para seleccionar y clic en el suelo para deseleccionar', async ({
    page,
  }) => {
    test.skip(!!test.info().project.use.isMobile, 'El perfil de iPad no tiene ratón');
    await startGame(page);
    const vp = page.viewportSize()!;
    await page.mouse.move(vp.width * 0.2, vp.height * 0.2);
    await page.mouse.down();
    await page.mouse.move(vp.width * 0.8, vp.height * 0.8, { steps: 6 });
    await page.mouse.up();
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '8');
    // Escape deselecciona.
    await page.keyboard.press('Escape');
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '0');
  });

  test('las unidades seleccionadas van adonde se les manda y se paran al llegar', async ({
    page,
  }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.8);
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '8');
    // Orden a la derecha de la pantalla: con toque en iPad, con clic derecho con ratón. No en
    // el borde: con el zoom del iPad (0,5) el paseo se iría a unos 20 s, justo el límite.
    const x = vp.width * 0.75;
    const y = vp.height * 0.5;
    if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y);
    else await page.mouse.click(x, y, { button: 'right' });
    const game = page.locator('#game');
    await expect(game).not.toHaveAttribute('data-moving', '0');
    await expect(game).toHaveAttribute('data-moving', '0', { timeout: 20_000 });
    await expect(game).toHaveAttribute('data-selection', '8');
  });
});
