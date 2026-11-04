import { expect, type Page, test } from '@playwright/test';
import { tapAt } from './helpers';

/** Píxel de la pantalla de la casilla (x, y) de la aldea, con la cámara al centro (zoom de empezar). */
async function screenOfTile(page: Page, x: number, y: number) {
  const vp = page.viewportSize()!;
  const zoom = await page.evaluate(() => ((window.devicePixelRatio || 1) >= 2 ? 0.5 : 1));
  const wx = (x - y) * 48;
  const wy = (x + y) * 24 - 32 * 24;
  return { x: vp.width / 2 + wx * zoom, y: vp.height / 2 + wy * zoom };
}

async function press(page: Page, name: string | RegExp) {
  const button = page.getByRole('button', { name });
  if (test.info().project.use.hasTouch) await button.tap();
  else await button.click();
}

test.describe('aldea', () => {
  test('recoger, mejorar la casa, construir y seguir igual al volver', async ({ page }) => {
    // Dos misiones ganadas: dos jornadas por recoger.
    await page.goto('/');
    await page.evaluate(() =>
      localStorage.setItem('age-of-serrano/campanas', JSON.stringify({ ejemplo: ['a', 'b'] })),
    );
    await page.goto('/?aldea');
    const game = page.locator('#game');
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'aldea');
    await expect(game).toHaveAttribute('data-village', 'lista', { timeout: 20_000 });
    await expect(game).toHaveAttribute('data-buildings', '1');

    await press(page, 'Recoger 2 jornadas');
    await expect(page.getByText(/^Desde tu última visita \(2 jornadas\)/)).toBeVisible();
    await press(page, 'Vale');

    // La casa del héroe, desde la lista de tus edificios: a nivel 2.
    const side = page.getByRole('complementary', { name: 'Aldea' });
    await side.getByText(/^Tus edificios/).click();
    await press(page, 'Casa del héroe (nivel 1)');
    await press(page, /^Mejorar a nivel 2/);
    await expect(page.getByText('Aldea de nivel 2')).toBeVisible();
    await press(page, 'Cerrar');

    // Un aserradero, tocando un sitio libre del mapa.
    await side.locator('[data-kind="aserradero"]').click();
    await expect(game).toHaveAttribute('data-mode', 'build');
    const spot = await screenOfTile(page, 12, 19);
    await tapAt(page, spot.x, spot.y);
    await expect(game).toHaveAttribute('data-buildings', '2');
    await expect(game).toHaveAttribute('data-mode', 'select');
    await expect(side.getByRole('heading', { name: /^Aserradero · nivel 1/ })).toBeVisible();

    // Al volver, la aldea sigue como estaba y no hay jornadas nuevas.
    await page.reload();
    await expect(game).toHaveAttribute('data-village', 'lista', { timeout: 20_000 });
    await expect(game).toHaveAttribute('data-buildings', '2');
    await expect(page.getByText('Aldea de nivel 2')).toBeVisible();
    await expect(page.getByRole('button', { name: /^Recoger/ })).toBeHidden();

    await press(page, 'Volver a la portada');
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
  });

  test('en una misión de campaña se llevan las tiendas de guerra y el personaje elegido', async ({
    page,
  }) => {
    // Tienda de infantería a nivel 2 (ataque, armadura y diamante) y Polifemo en lugar del soldado.
    await page.goto('/');
    await page.evaluate(() =>
      localStorage.setItem(
        'age-of-serrano/aldea/local',
        JSON.stringify({
          format: 'age-of-serrano/aldea',
          version: 1,
          days: 0,
          wins: 0,
          resources: {},
          respect: 20,
          buildings: [
            { id: 1, kind: 'casa-heroe', x: 14, y: 14, level: 2 },
            { id: 2, kind: 'tienda-infanteria', x: 4, y: 4, level: 2 },
          ],
          nextId: 3,
          choices: { soldado: 'polifemo' },
        }),
      ),
    );
    await page.goto('/?campana=ejemplo&mision=1');
    await press(page, 'Toca para empezar la misión 1');
    const game = page.locator('#game');
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(game).toHaveAttribute('data-aldea-mejoras', '3');
    await expect(game).toHaveAttribute('data-aldea-personajes', 'polifemo');

    // En la escaramuza, no.
    await page.goto('/?mapa=prueba');
    await press(page, 'Toca para empezar');
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(game).toHaveAttribute('data-aldea-mejoras', '0');
    await expect(game).toHaveAttribute('data-aldea-personajes', '');
  });

  test('en la portada, el botón de la aldea', async ({ page }) => {
    await page.goto('/');
    await press(page, 'Aldea');
    await expect(page.locator('#game')).toHaveAttribute('data-village', 'lista', {
      timeout: 20_000,
    });
  });
});
