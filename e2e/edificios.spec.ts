import { expect, type Page, test } from '@playwright/test';
import { startGame } from './helpers';

/** Punto de pantalla de un punto del mapa (casillas) a altura `h`, según la cámara de la partida. */
async function screenOf(page: Page, x: number, y: number, h: number) {
  const camera = await page.locator('#game').getAttribute('data-camera');
  const [cx, cy, zoom] = camera!.split(',').map(Number) as [number, number, number];
  const vp = page.viewportSize()!;
  const wx = (x - y) * 32;
  const wy = (x + y) * 16 - h * 12;
  return { x: (wx - cx) * zoom + vp.width / 2, y: (wy - cy) * zoom + vp.height / 2 };
}

async function tapAt(page: Page, x: number, y: number) {
  if (test.info().project.use.hasTouch) await page.touchscreen.tap(x, y);
  else await page.mouse.click(x, y);
}

test.describe('edificios y recursos', () => {
  test('tocar el centro urbano o un árbol muestra lo que es en el panel', async ({ page }) => {
    await startGame(page);
    const panel = page.getByRole('region', { name: 'Selección' });

    // Centro urbano del jugador 1: casillas (3, 8) a (5, 10), centro en (4,5, 9,5).
    const center = await screenOf(page, 4.5, 9.5, 1);
    await tapAt(page, center.x, center.y - 20);
    await expect(page.locator('#game')).toHaveAttribute('data-selection', '1');
    await expect(panel.getByRole('heading', { name: 'Centro urbano' })).toBeVisible();
    await expect(panel.getByText('+15')).toBeVisible();

    // Árbol en la casilla (8, 13).
    const tree = await screenOf(page, 8.5, 13.5, 1);
    await tapAt(page, tree.x, tree.y - 16);
    await expect(panel.getByRole('heading', { name: 'Árbol' })).toBeVisible();
    await expect(panel.getByText('Madera')).toBeVisible();
  });
});
