import { expect, type Locator, test } from '@playwright/test';
import { fingerDrag, startGame } from './helpers';

/** Mantener pulsado un botón (Pointer Events sintéticos, valen para dedo y ratón). */
async function hold(button: Locator, ms = 700): Promise<void> {
  await button.dispatchEvent('pointerdown', { button: 0, pointerId: 9, isPrimary: true });
  await button.page().waitForTimeout(ms);
  await button.dispatchEvent('pointerup', { button: 0, pointerId: 9, isPrimary: true });
  await button.dispatchEvent('click');
}

test.describe('grupos de control', () => {
  test('mantener pulsado guarda el grupo y tocarlo lo vuelve a elegir', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    const game = page.locator('#game');
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await expect(game).toHaveAttribute('data-selection', '8');

    const group = page.getByRole('toolbar', { name: 'Grupos' }).getByRole('button', {
      name: /^Grupo 1/,
    });
    await hold(group);
    await expect(group).toHaveAccessibleName('Grupo 1, 8 unidades');

    // Una caja en una esquina vacía deja la selección vacía.
    await fingerDrag(page, vp.width * 0.9, vp.height * 0.12, vp.width * 0.97, vp.height * 0.2);
    await expect(game).toHaveAttribute('data-selection', '0');
    if (test.info().project.use.hasTouch) await group.tap();
    else await group.click();
    await expect(game).toHaveAttribute('data-selection', '8');
  });

  test('el botón Ejército selecciona mis unidades militares (sin los aldeanos)', async ({
    page,
  }) => {
    await startGame(page);
    const army = page.getByRole('button', { name: 'Ejército' });
    if (test.info().project.use.hasTouch) await army.tap();
    else await army.click();
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '5');
  });

  test('con teclado: Ctrl+1 guarda, 1 elige y dos veces 1 lleva la cámara', async ({ page }) => {
    test.skip(!!test.info().project.use.isMobile, 'El perfil de iPad no tiene teclado');
    await startGame(page);
    const vp = page.viewportSize()!;
    const game = page.locator('#game');
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await page.keyboard.press('Control+1');
    await page.keyboard.press('Escape');
    await expect(game).toHaveAttribute('data-selection', '0');
    await page.keyboard.press('1');
    await expect(game).toHaveAttribute('data-selection', '8');

    // Se aleja la cámara y dos pulsaciones seguidas la traen de vuelta.
    const home = await game.getAttribute('data-camera');
    await page.mouse.move(vp.width / 2, vp.height / 2);
    await page.keyboard.down('ArrowRight');
    await page.waitForTimeout(400);
    await page.keyboard.up('ArrowRight');
    await expect(game).not.toHaveAttribute('data-camera', home!);
    const away = await game.getAttribute('data-camera');
    await page.keyboard.press('1');
    await page.keyboard.press('1');
    await expect(game).not.toHaveAttribute('data-camera', away!);
  });

  test('con teclado: coma selecciona el ejército y Espacio centra la cámara', async ({ page }) => {
    test.skip(!!test.info().project.use.isMobile, 'El perfil de iPad no tiene teclado');
    await startGame(page);
    const game = page.locator('#game');
    await page.keyboard.press(',');
    await expect(game).toHaveAttribute('data-selection', '5');
    const home = await game.getAttribute('data-camera');
    await page.mouse.move(400, 300);
    await page.keyboard.down('ArrowLeft');
    await page.waitForTimeout(400);
    await page.keyboard.up('ArrowLeft');
    await expect(game).not.toHaveAttribute('data-camera', home!);
    const away = await game.getAttribute('data-camera');
    await page.keyboard.press(' ');
    await expect(game).not.toHaveAttribute('data-camera', away!);
  });
});
