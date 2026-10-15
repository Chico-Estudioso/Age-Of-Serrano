import { expect, type Page, test } from '@playwright/test';
import { fingerDrag, startGame } from './helpers';

/** Punto de pantalla de un punto del mapa (casillas) a altura `h`, según la cámara de la partida. */
async function screenOf(page: Page, x: number, y: number, h: number) {
  const camera = await page.locator('#game').getAttribute('data-camera');
  const [cx, cy, zoom] = camera!.split(',').map(Number) as [number, number, number];
  const vp = page.viewportSize()!;
  // Casilla de 96 x 48 píxeles de mundo; cada nivel de altura sube 18.
  const wx = (x - y) * 48;
  const wy = (x + y) * 24 - h * 18;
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

  test('los aldeanos van a la mina de oro y se ponen a recoger', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    const touch = !!test.info().project.use.hasTouch;
    const game = page.locator('#game');
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    await expect(game).toHaveAttribute('data-selection', '8');
    const villagers = page
      .getByRole('region', { name: 'Selección' })
      .getByRole('button', { name: 'Aldeano, 3' });
    if (touch) await villagers.tap();
    else await villagers.click();
    await expect(game).toHaveAttribute('data-selection', '3');

    // La cámara a la mina (casillas (10, 4) a (11, 5)), centro (11, 5) en el mundo (288, 384),
    // tocando el minimapa: el mapa de 32 x 32 lo ocupa entero, a 224 / 3072 puntos por píxel.
    const minimap = page.getByRole('img', { name: 'Minimapa' });
    const box = (await minimap.boundingBox())!;
    const scale = 224 / 3072;
    const at = { x: box.x + (288 + 1536) * scale, y: box.y + 384 * scale };
    const before = await game.getAttribute('data-camera');
    if (touch) await page.touchscreen.tap(at.x, at.y);
    else await page.mouse.click(at.x, at.y);
    await expect(game).not.toHaveAttribute('data-camera', before!);

    const mine = await screenOf(page, 11, 5, 1);
    if (touch) await page.touchscreen.tap(mine.x, mine.y - 8);
    else await page.mouse.click(mine.x, mine.y - 8, { button: 'right' });
    await expect(game).not.toHaveAttribute('data-gathering', '0', { timeout: 20_000 });
  });

  test('el centro urbano entrena un aldeano con la botonera', async ({ page }) => {
    await startGame(page);
    const touch = !!test.info().project.use.hasTouch;
    const center = await screenOf(page, 4.5, 9.5, 1);
    await tapAt(page, center.x, center.y - 20);
    const panel = page.getByRole('region', { name: 'Selección' });
    await expect(panel.getByRole('heading', { name: 'Centro urbano' })).toBeVisible();

    const train = page
      .getByRole('toolbar', { name: 'Órdenes' })
      .getByRole('button', { name: /Aldeano/ });
    if (touch) await train.tap();
    else await train.click();
    const resources = page.getByRole('status', { name: 'Recursos' });
    await expect(resources.getByLabel('Comida: 150')).toBeVisible();
    await expect(panel.getByRole('button', { name: /^Aldeano, \d+ %/ })).toBeVisible();
    // 12 segundos de entrenamiento: sale y la población sube.
    await expect(resources.getByLabel('Población: 9 de 15')).toBeVisible({ timeout: 20_000 });
  });

  test('con el punto de reunión en la mina, el aldeano nuevo se pone a sacar oro', async ({
    page,
  }) => {
    await startGame(page);
    const touch = !!test.info().project.use.hasTouch;
    const game = page.locator('#game');
    const center = await screenOf(page, 4.5, 9.5, 1);
    await tapAt(page, center.x, center.y - 20);
    const toolbar = page.getByRole('toolbar', { name: 'Órdenes' });
    const rally = toolbar.getByRole('button', { name: /^Reunión/ });
    if (touch) await rally.tap();
    else await rally.click();
    await expect(page.getByText(/^Punto de reunión: /)).toBeVisible();

    // Mina de oro en las casillas (10, 4) a (11, 5), centro (11, 5).
    const mine = await screenOf(page, 11, 5, 1);
    await tapAt(page, mine.x, mine.y - 8);
    await expect(page.getByText(/^Punto de reunión: /)).toBeHidden();
    await expect(game).toHaveAttribute('data-selection', '1');

    const train = toolbar.getByRole('button', { name: /^Aldeano/ });
    if (touch) await train.tap();
    else await train.click();
    // 12 segundos de entrenamiento, el camino hasta la mina y a recoger.
    await expect(game).not.toHaveAttribute('data-gathering', '0', { timeout: 30_000 });
  });

  test('los aldeanos construyen una granja y uno se queda a cultivarla', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    const touch = !!test.info().project.use.hasTouch;
    const game = page.locator('#game');
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    const villagers = page
      .getByRole('region', { name: 'Selección' })
      .getByRole('button', { name: 'Aldeano, 3' });
    if (touch) await villagers.tap();
    else await villagers.click();
    const farm = page.getByRole('toolbar', { name: 'Órdenes' }).getByRole('button', {
      name: /^Granja/,
    });
    if (touch) await farm.tap();
    else await farm.click();
    await expect(game).toHaveAttribute('data-placing', 'granja');
    // Casillas libres (8, 7) a (9, 8), centro (9, 8).
    const spot = await screenOf(page, 9, 8, 1);
    if (touch) {
      await page.touchscreen.tap(spot.x, spot.y);
      await page.touchscreen.tap(spot.x, spot.y);
    } else {
      await page.mouse.move(spot.x, spot.y);
      await page.mouse.click(spot.x, spot.y);
    }
    await expect(
      page.getByRole('status', { name: 'Recursos' }).getByLabel('Madera: 140'),
    ).toBeVisible();
    // 15 segundos de trabajo entre tres; al acabar, uno se pone a cultivar.
    await expect(game).toHaveAttribute('data-buildings', '2', { timeout: 30_000 });
    await expect(game).toHaveAttribute('data-gathering', '1', { timeout: 10_000 });
  });

  test('los aldeanos construyen una casa con la botonera y da población', async ({ page }) => {
    await startGame(page);
    const vp = page.viewportSize()!;
    const touch = !!test.info().project.use.hasTouch;
    const game = page.locator('#game');
    await fingerDrag(page, vp.width * 0.2, vp.height * 0.2, vp.width * 0.8, vp.height * 0.6);
    const villagers = page
      .getByRole('region', { name: 'Selección' })
      .getByRole('button', { name: 'Aldeano, 3' });
    if (touch) await villagers.tap();
    else await villagers.click();
    await expect(game).toHaveAttribute('data-selection', '3');

    const house = page.getByRole('toolbar', { name: 'Órdenes' }).getByRole('button', {
      name: /^Casa/,
    });
    if (touch) await house.tap();
    else await house.click();
    await expect(game).toHaveAttribute('data-placing', 'casa');
    await expect(page.getByText(/^Casa: (toca|clic)/)).toBeVisible();

    // Casillas libres (8, 7) a (9, 8), centro (9, 8): con el ratón, el fantasma sigue al
    // puntero y el clic construye; con el dedo, un toque lo lleva allí y otro construye.
    const spot = await screenOf(page, 9, 8, 1);
    if (touch) {
      await page.touchscreen.tap(spot.x, spot.y);
      await expect(game).toHaveAttribute('data-placing', 'casa');
      await page.touchscreen.tap(spot.x, spot.y);
    } else {
      await page.mouse.move(spot.x, spot.y);
      await page.mouse.click(spot.x, spot.y);
    }
    await expect(game).toHaveAttribute('data-placing', '');
    await expect(game).toHaveAttribute('data-sites', '1');
    const resources = page.getByRole('status', { name: 'Recursos' });
    await expect(resources.getByLabel('Madera: 175')).toBeVisible();
    // 25 segundos de trabajo entre tres aldeanos, más el camino.
    await expect(game).toHaveAttribute('data-buildings', '2', { timeout: 30_000 });
    await expect(resources.getByLabel('Población: 8 de 25')).toBeVisible();
  });
});
