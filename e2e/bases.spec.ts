import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';

/** El mapa de prueba con una segunda base, arriba a la derecha, y lo que se pida al lado. */
async function startWithTwoBases(page: Page, extra: object[] = []): Promise<void> {
  const map = JSON.parse(readFileSync('src/data/maps/prueba.json', 'utf8'));
  map.buildings.push({ kind: 'centro-urbano', owner: 1, x: 24, y: 9 });
  map.units.push(...extra);
  await page.addInitScript(
    (data) => sessionStorage.setItem('age-of-serrano:probar', data),
    JSON.stringify({ map, mapId: null, saved: true }),
  );
  await page.goto('/?probar');
  const start = page.getByRole('button', { name: 'Toca para probar el mapa' });
  if (test.info().project.use.hasTouch) await start.tap();
  else await start.click();
  await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
}

test.describe('bases', () => {
  test('con dos centros urbanos, un botón por base lleva la cámara sin soltar lo elegido', async ({
    page,
  }) => {
    await startWithTwoBases(page);
    const touch = !!test.info().project.use.hasTouch;
    const press = async (name: string | RegExp) => {
      const button = page.getByRole('button', { name });
      if (touch) await button.tap();
      else await button.click();
    };
    const game = page.locator('#game');
    const bases = page.getByRole('toolbar', { name: 'Bases' });
    await expect(bases.getByRole('button')).toHaveCount(2);
    await press('Ejército');
    await expect(game).toHaveAttribute('data-selection', '5');

    // La cámara se publica en el fotograma siguiente: hay que esperar a cada salto.
    const jump = async (name: string) => {
      const before = (await game.getAttribute('data-camera'))!;
      await press(name);
      await expect(game).not.toHaveAttribute('data-camera', before);
      return (await game.getAttribute('data-camera'))!;
    };
    const away = await jump('Base 2');
    const home = await jump('Base 1');
    expect(home).not.toBe(away);
    expect(await jump('Base 2')).toBe(away);
    expect(await jump('Base 1')).toBe(home);
    await expect(game).toHaveAttribute('data-selection', '5');

    // No tapa a los demás paneles, ni en horizontal ni en vertical.
    if (touch) {
      for (const size of [
        { width: 1180, height: 820 },
        { width: 820, height: 1180 },
      ]) {
        await page.setViewportSize(size);
        const box = (await bases.boundingBox())!;
        for (const other of ['.hud-resources', '.hud-quick:not(.hud-bases)', '.hud-selection']) {
          const b = (await page.locator(other).boundingBox())!;
          const apart =
            box.x + box.width <= b.x ||
            b.x + b.width <= box.x ||
            box.y + box.height <= b.y ||
            b.y + b.height <= box.y;
          expect(apart, other).toBe(true);
        }
      }
    }
  });

  test('la base que atacan se pone en rojo', async ({ page }) => {
    await startWithTwoBases(page, [
      { kind: 'soldado', owner: 1, x: 23.5, y: 13.5 },
      { kind: 'soldado', owner: 2, x: 24.5, y: 13.5 },
    ]);
    const attacked = page.getByRole('button', { name: 'Base 2, la están atacando' });
    await expect(attacked).toBeVisible();
    await expect(page.getByRole('button', { name: 'Base 1', exact: true })).toBeVisible();
    // Con el teclado, el guion va derecho a ella.
    if (test.info().project.use.isMobile) return;
    const game = page.locator('#game');
    const before = (await game.getAttribute('data-camera'))!;
    await page.keyboard.press('-');
    await expect(game).not.toHaveAttribute('data-camera', before);
  });

  test('con una sola base no hay botones', async ({ page }) => {
    await page.goto('/?mapa=prueba');
    const start = page.getByRole('button', { name: 'Toca para empezar' });
    if (test.info().project.use.hasTouch) await start.tap();
    else await start.click();
    await expect(page.getByRole('toolbar', { name: 'Grupos' })).toBeVisible();
    await expect(page.locator('.hud-bases')).toBeHidden();
  });
});
