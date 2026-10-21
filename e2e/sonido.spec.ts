import { expect, type Locator, test } from '@playwright/test';
import { screenOf, startGame, tapAt } from './helpers';

async function press(button: Locator) {
  if (test.info().project.use.hasTouch) await button.tap();
  else await button.click();
}

test.describe('sonido', () => {
  test('el menú tiene los volúmenes y se recuerdan al volver', async ({ page }) => {
    await startGame(page);
    await press(page.getByRole('button', { name: 'Menú' }));
    const menu = page.getByRole('dialog', { name: 'Partida en pausa' });
    const sound = menu.getByRole('group', { name: 'Sonido' });
    await expect(sound.getByRole('slider', { name: 'General' })).toHaveValue('80');
    await expect(sound.getByRole('slider', { name: 'Efectos' })).toHaveValue('80');
    const music = sound.getByRole('slider', { name: 'Música' });
    await expect(music).toHaveValue('60');
    await music.fill('0');

    await startGame(page);
    await press(page.getByRole('button', { name: 'Menú' }));
    await expect(menu.getByRole('slider', { name: 'Música' })).toHaveValue('0');
    await expect(menu.getByRole('slider', { name: 'General' })).toHaveValue('80');
  });

  test('elegir una unidad suena', async ({ page, browserName }) => {
    // En Linux sin tarjeta de sonido, WebKit puede no tener audio; el iPad se prueba a mano.
    test.skip(browserName !== 'chromium', 'solo con audio de verdad');
    await startGame(page);
    const game = page.locator('#game');
    const before = Number(await game.getAttribute('data-sounds'));
    // Soldado del jugador 1 en (5,3, 5,5).
    const soldier = await screenOf(page, 5.3, 5.5, 1);
    await tapAt(page, soldier.x, soldier.y - 20);
    await expect(game).toHaveAttribute('data-selection', '1');
    await expect
      .poll(async () => Number(await game.getAttribute('data-sounds')))
      .toBeGreaterThan(before);
  });
});
