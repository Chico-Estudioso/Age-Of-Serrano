import { expect, type Locator, type Page, test } from '@playwright/test';

async function press(button: Locator) {
  if (test.info().project.use.hasTouch) await button.tap();
  else await button.click();
}

/** Quita del mundo guardado todo lo del jugador `owner` (la partida queda decidida). */
async function wipeOut(page: Page, owner: number) {
  await page.evaluate(async (player) => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('age-of-serrano');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const tx = db.transaction('estados', 'readwrite');
    const store = tx.objectStore('estados');
    const all = await new Promise<{ id: string; snapshot: string }[]>((resolve, reject) => {
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result as { id: string; snapshot: string }[]);
      req.onerror = () => reject(req.error);
    });
    for (const state of all) {
      const snapshot = JSON.parse(state.snapshot) as {
        world: { units: { owner: number }[]; buildings: { owner: number }[] };
      };
      snapshot.world.units = snapshot.world.units.filter((u) => u.owner !== player);
      snapshot.world.buildings = snapshot.world.buildings.filter((b) => b.owner !== player);
      store.put({ ...state, snapshot: JSON.stringify(snapshot) });
    }
    await new Promise<void>((resolve, reject) => {
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  }, owner);
}

test.describe('escaramuza', () => {
  test('el menú elige mapa aleatorio, tamaño, semilla y rival', async ({ page }) => {
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Escaramuza' }));
    const menu = page.getByRole('dialog', { name: 'Escaramuza' });
    await expect(menu).toBeVisible();

    // El tamaño y la semilla solo salen con el mapa aleatorio.
    const size = menu.getByRole('radio', { name: 'Pequeño (64)' });
    await expect(size).toBeHidden();
    await menu.getByRole('radio', { name: 'Aleatorio' }).check();
    await expect(size).toBeVisible();
    await size.check();
    await menu.getByRole('spinbutton', { name: 'Semilla' }).fill('7');
    await menu.getByRole('radio', { name: 'Fácil' }).check();
    await press(menu.getByRole('button', { name: 'Empezar' }));

    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(page.locator('#game')).toHaveAttribute('data-map', 'aleatorio');
    const params = new URL(page.url()).searchParams;
    expect(Object.fromEntries(params)).toEqual({
      mapa: 'aleatorio',
      tamano: '64',
      semilla: '7',
      ia: 'facil',
    });
    // El jugador empieza con su centro urbano.
    await expect(page.locator('#game')).toHaveAttribute('data-buildings', '1');
  });

  test('cancelar no empieza nada', async ({ page }) => {
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Escaramuza' }));
    const menu = page.getByRole('dialog', { name: 'Escaramuza' });
    await press(menu.getByRole('button', { name: 'Cancelar' }));
    await expect(menu).toBeHidden();
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
  });

  test('sin nada del rival se gana; seguir mirando quita la pausa', async ({ page }) => {
    await page.goto('/?mapa=prueba&ia=no');
    await press(page.getByRole('button', { name: 'Toca para empezar' }));
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    const game = page.locator('#game');
    await expect(game).not.toHaveAttribute('data-outcome', /.+/);

    await press(page.getByRole('button', { name: 'Menú' }));
    const pause = page.getByRole('dialog', { name: 'Partida en pausa' });
    await press(pause.getByRole('button', { name: 'Guardar partida' }));
    await expect(pause.getByRole('status')).toHaveText('Partida guardada.');
    await wipeOut(page, 2);

    await page.goto('/?mapa=prueba&ia=no');
    await press(page.getByRole('button', { name: 'Continuar partida' }));
    const end = page.getByRole('dialog', { name: '¡Victoria!' });
    await expect(end).toBeVisible();
    await expect(game).toHaveAttribute('data-outcome', 'victoria');
    await expect(game).toHaveAttribute('data-paused', 'true');

    await press(end.getByRole('button', { name: 'Seguir mirando' }));
    await expect(end).toBeHidden();
    await expect(game).toHaveAttribute('data-paused', 'false');
  });

  test('sin nada propio se pierde y se vuelve al inicio', async ({ page }) => {
    await page.goto('/?mapa=prueba&ia=no');
    await press(page.getByRole('button', { name: 'Toca para empezar' }));
    await press(page.getByRole('button', { name: 'Menú' }));
    const pause = page.getByRole('dialog', { name: 'Partida en pausa' });
    await press(pause.getByRole('button', { name: 'Guardar partida' }));
    await expect(pause.getByRole('status')).toHaveText('Partida guardada.');
    await wipeOut(page, 1);

    await page.goto('/?mapa=prueba&ia=no');
    await press(page.getByRole('button', { name: 'Continuar partida' }));
    const end = page.getByRole('dialog', { name: 'Derrota' });
    await expect(end).toBeVisible();
    await expect(page.locator('#game')).toHaveAttribute('data-outcome', 'derrota');

    await press(end.getByRole('button', { name: 'Volver al inicio' }));
    await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    await expect(page.locator('body')).not.toHaveAttribute('data-scene', 'partida');
  });
});
