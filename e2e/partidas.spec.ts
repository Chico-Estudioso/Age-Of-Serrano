import { expect, type Locator, test } from '@playwright/test';
import { screenOf, startGame, tapAt } from './helpers';

async function press(button: Locator) {
  if (test.info().project.use.hasTouch) await button.tap();
  else await button.click();
}

test.describe('guardar y cargar', () => {
  test('el menú pausa; la partida guardada se carga desde el menú y desde la portada', async ({
    page,
  }) => {
    await startGame(page);
    const game = page.locator('#game');
    const resources = page.getByRole('status', { name: 'Recursos' });

    // Algo que se note al cargar: un aldeano en la cola del centro urbano (50 de comida).
    const center = await screenOf(page, 4.5, 9.5, 1);
    await tapAt(page, center.x, center.y - 20);
    await press(
      page.getByRole('toolbar', { name: 'Órdenes' }).getByRole('button', { name: /Aldeano/ }),
    );
    await expect(resources.getByLabel('Comida: 150')).toBeVisible();

    await press(page.getByRole('button', { name: 'Menú' }));
    const menu = page.getByRole('dialog', { name: 'Partida en pausa' });
    await expect(menu).toBeVisible();
    await expect(game).toHaveAttribute('data-paused', 'true');
    await expect(menu.getByText('No hay partidas guardadas.')).toBeVisible();
    const camera = await game.getAttribute('data-camera');

    await press(menu.getByRole('button', { name: 'Guardar partida' }));
    await expect(menu.getByRole('status')).toHaveText('Partida guardada.');
    const saves = menu.getByRole('list', { name: 'Partidas guardadas' }).getByRole('listitem');
    await expect(saves).toHaveCount(1);
    await expect(saves.first()).toContainText('Prueba');
    await expect(saves.first()).toContainText(/ · \d+:\d\d de juego/);

    // Cargar abre la página otra vez y pide un toque (el audio de Safari lo necesita).
    await press(saves.first().getByRole('button', { name: 'Cargar' }));
    const load = page.getByRole('button', { name: 'Toca para cargar la partida' });
    await press(load);
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(resources.getByLabel('Comida: 150')).toBeVisible();
    await expect(game).toHaveAttribute('data-camera', camera!);
    await expect(game).toHaveAttribute('data-paused', 'false');
    expect(new URL(page.url()).searchParams.has('cargar')).toBe(false);

    // En la portada, "Continuar partida" sigue la última guardada.
    await page.goto('/?mapa=prueba');
    await press(page.getByRole('button', { name: 'Continuar partida' }));
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(resources.getByLabel('Comida: 150')).toBeVisible();

    // Borrar pide confirmación.
    await press(page.getByRole('button', { name: 'Menú' }));
    await press(saves.first().getByRole('button', { name: 'Borrar' }));
    await press(saves.first().getByRole('button', { name: 'Sí, borrar' }));
    await expect(menu.getByRole('status')).toHaveText('Partida borrada.');
    await expect(menu.getByText('No hay partidas guardadas.')).toBeVisible();
    await press(menu.getByRole('button', { name: 'Volver a la partida' }));
    await expect(menu).toBeHidden();
    await expect(game).toHaveAttribute('data-paused', 'false');

    await page.goto('/?mapa=prueba');
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Continuar partida' })).toBeHidden();
  });

  test('con teclado, F10 abre el menú y Esc lo cierra', async ({ page }) => {
    await startGame(page);
    const game = page.locator('#game');
    const menu = page.getByRole('dialog', { name: 'Partida en pausa' });
    await page.keyboard.press('F10');
    await expect(menu).toBeVisible();
    await expect(game).toHaveAttribute('data-paused', 'true');
    await page.keyboard.press('Escape');
    await expect(menu).toBeHidden();
    await expect(game).toHaveAttribute('data-paused', 'false');
  });

  test('una partida que ya no está guardada empieza una nueva', async ({ page }) => {
    await page.goto('/?mapa=prueba&cargar=partida-1');
    await expect(page.getByRole('status')).toHaveText('Esa partida ya no está guardada.');
    await press(page.getByRole('button', { name: 'Toca para empezar' }));
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(page.locator('#game')).toHaveAttribute('data-map', 'prueba');
  });
});
