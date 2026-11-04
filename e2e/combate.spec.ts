import { expect, type Locator, test } from '@playwright/test';
import { fingerDrag, screenOf, startGame, tapAt } from './helpers';

async function press(button: Locator) {
  if (test.info().project.use.hasTouch) await button.tap();
  else await button.click();
}

test.describe('combate', () => {
  test('el panel de un soldado dice su vida, su ataque, su armadura y sus contadores', async ({
    page,
  }) => {
    await startGame(page);
    // Soldado del jugador 1 en (5,3, 5,5).
    const soldier = await screenOf(page, 5.3, 5.5, 1);
    await tapAt(page, soldier.x, soldier.y - 20);
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '1');
    const panel = page.getByRole('region', { name: 'Selección' });
    await expect(panel.getByRole('heading', { name: 'Soldado' })).toBeVisible();
    await expect(panel.getByText('60/60')).toBeVisible();
    await expect(panel.getByText('7 de corte')).toBeVisible();
    await expect(panel.getByText('edificio (×1,5) y lanceros (×1,5)')).toBeVisible();
    await expect(panel.getByText(/^corte 25 %/)).toBeVisible();
    await expect(panel.getByText('a distancia', { exact: true })).toBeVisible();
  });

  test('atacar y mover: el botón pide el destino y las unidades van hacia allí', async ({
    page,
  }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    const game = page.locator('#game');
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await expect(game).toHaveAttribute('data-selection', '8');
    const toolbar = page.getByRole('toolbar', { name: 'Órdenes' });
    await press(toolbar.getByRole('button', { name: /^Atacar y mover/ }));
    await expect(game).toHaveAttribute('data-placing', 'attackMove');
    await expect(page.getByText(/^Atacar y mover: /)).toBeVisible();
    await tapAt(page, vp.width * 0.9, vp.height * 0.45);
    await expect(game).toHaveAttribute('data-placing', '');
    await expect(page.getByText(/^Atacar y mover: /)).toBeHidden();
    await expect(game).not.toHaveAttribute('data-moving', '0');
  });
});
