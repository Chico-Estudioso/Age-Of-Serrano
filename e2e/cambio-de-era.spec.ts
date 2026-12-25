import { readFileSync } from 'node:fs';
import { expect, test, type Locator, type Page } from '@playwright/test';
import { screenOf, tapAt } from './helpers';

/** El mapa de prueba con la comida que se diga, y el centro urbano elegido. */
async function startWithFood(page: Page, comida: number): Promise<void> {
  const map = JSON.parse(readFileSync('src/data/maps/prueba.json', 'utf8'));
  for (const player of map.players) player.resources = { ...player.resources, comida };
  await page.addInitScript(
    (data) => sessionStorage.setItem('age-of-serrano:probar', data),
    JSON.stringify({ map, mapId: null, saved: true }),
  );
  await page.goto('/?probar');
  await press(page.getByRole('button', { name: 'Toca para probar el mapa' }));
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
  const center = await screenOf(page, 4.5, 9.5, 1);
  await tapAt(page, center.x, center.y - 20);
}

const press = (button: Locator): Promise<void> =>
  test.info().project.use.hasTouch ? button.tap() : button.click();

test.describe('cambio de era', () => {
  test('el botón de la edad enseña lo que llega y, al confirmar, avanza', async ({ page }) => {
    await startWithFood(page, 600);
    const game = page.locator('#game');
    const resources = page.getByRole('status', { name: 'Recursos' });
    const toolbar = page.getByRole('toolbar', { name: 'Órdenes' });
    const dialog = page.getByRole('dialog', { name: 'Nueva Era' });

    await press(toolbar.getByRole('button', { name: /Nueva Era/ }));
    await expect(dialog).toBeVisible();
    await expect(dialog.getByText('Ahora: Pasado Profundo')).toBeVisible();
    await expect(dialog.getByRole('list', { name: 'Tropas' })).toContainText('Pistolero');
    await expect(dialog.getByRole('list', { name: 'Edificios' })).toContainText('Herrería');
    // La partida espera, y todo cabe sin que los botones se salgan de la pantalla.
    await expect(game).toHaveAttribute('data-paused', 'true');
    for (const name of ['Avanzar', 'Volver']) {
      const box = (await dialog.getByRole('button', { name }).boundingBox())!;
      const size = page.viewportSize()!;
      expect(box.height).toBeGreaterThanOrEqual(44);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
      expect(box.x + box.width).toBeLessThanOrEqual(size.width);
    }

    // Volver no gasta nada.
    await press(dialog.getByRole('button', { name: 'Volver' }));
    await expect(dialog).toBeHidden();
    await expect(game).toHaveAttribute('data-paused', 'false');
    await expect(resources.getByLabel('Comida: 600')).toBeVisible();

    await press(toolbar.getByRole('button', { name: /Nueva Era/ }));
    await press(dialog.getByRole('button', { name: 'Avanzar' }));
    await expect(dialog).toBeHidden();
    await expect(game).toHaveAttribute('data-paused', 'false');
    await expect(page.getByRole('button', { name: /^Nueva Era, \d+ %/ })).toBeVisible();
    await expect(resources.getByLabel('Comida: 600')).toBeHidden();
  });

  test('sin recursos se puede mirar, pero no avanzar', async ({ page }) => {
    await startWithFood(page, 100);
    const toolbar = page.getByRole('toolbar', { name: 'Órdenes' });
    await press(toolbar.getByRole('button', { name: /Nueva Era/ }));
    const dialog = page.getByRole('dialog', { name: 'Nueva Era' });
    await expect(dialog.getByText('Todavía no: faltan recursos')).toBeVisible();
    await expect(dialog.getByRole('button', { name: 'Avanzar' })).toBeDisabled();
    await page.keyboard.press('Escape');
    await expect(dialog).toBeHidden();
    await expect(page.locator('#game')).toHaveAttribute('data-paused', 'false');
  });
});
