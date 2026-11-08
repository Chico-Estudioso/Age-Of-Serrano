import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

/**
 * La campaña en desarrollo de principio a fin, en el propio ordenador (sin
 * Firebase, todo en el navegador): el autor publica una campaña de su editor y
 * una colaboradora con permiso de verla la juega y vuelve al panel.
 * `?equipo&como=<correo>` enseña el panel de esa colaboradora (solo en local).
 */

const CARLA = 'carla@ejemplo.com';
const MAP_ID = 'mapa-campana';

/** Una misión del ejemplo guardada en el editor y una campaña del editor con ella. */
async function saveCampaign(page: Page): Promise<void> {
  const map = {
    ...(JSON.parse(
      readFileSync(
        new URL('../src/data/campaigns/ejemplo/la-llegada.json', import.meta.url),
        'utf8',
      ),
    ) as Record<string, unknown>),
    name: 'El valle',
  };
  await page.evaluate(
    async ({ id, json, info, drafts }) => {
      localStorage.setItem('age-of-serrano/editor-campanas', drafts);
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const open = indexedDB.open('age-of-serrano-mapas', 1);
        open.onupgradeneeded = () => {
          open.result.createObjectStore('fichas', { keyPath: 'id' });
          open.result.createObjectStore('mapas', { keyPath: 'id' });
        };
        open.onsuccess = () => resolve(open.result);
        open.onerror = () => reject(open.error);
      });
      const tx = db.transaction(['fichas', 'mapas'], 'readwrite');
      tx.objectStore('mapas').put({ id, json });
      tx.objectStore('fichas').put(info);
      await new Promise((done) => (tx.oncomplete = done));
      db.close();
    },
    {
      id: MAP_ID,
      json: JSON.stringify(map),
      info: { id: MAP_ID, name: 'El valle', width: 32, height: 32, savedAt: 1 },
      drafts: JSON.stringify([
        {
          id: 'borrador-1',
          name: 'Prueba del equipo',
          description: 'Para que la jueguen',
          author: '',
          missions: [MAP_ID],
          village: [],
        },
      ]),
    },
  );
}

test.describe('equipo: campaña en desarrollo', () => {
  test('el autor la publica y quien puede verla la juega y vuelve al equipo', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'la parte del autor es de escritorio');
    page.on('dialog', (dialog) => void dialog.accept());
    await page.goto('/');
    await saveCampaign(page);

    // El autor invita a Carla para ver la campaña y la publica.
    await page.goto('/?equipo');
    const panel = page.getByRole('region', { name: 'Equipo', exact: true });
    const invite = page.getByRole('form', { name: 'Invitar' });
    await invite.getByLabel('Correo de Google').fill(CARLA);
    await invite.getByLabel('Nombre').fill('Carla');
    await invite.getByLabel('Voces (nuevo)').uncheck();
    await invite.getByLabel('Ver la campaña (nuevo)').check();
    await invite.getByRole('button', { name: 'Invitar' }).click();
    await expect(panel.getByRole('status')).toHaveText(
      'Carla ya está en el equipo: ver la campaña.',
    );
    const publish = page.getByRole('group', { name: 'Publicar una campaña' });
    await publish.getByLabel('Campaña para publicar').selectOption({ label: 'Prueba del equipo' });
    await publish.getByRole('button', { name: 'Publicar' }).click();
    await expect(panel.getByRole('status')).toHaveText(
      /^Publicada «Prueba del equipo»: 1 misión · /,
    );
    await expect(
      page.getByRole('group', { name: 'Campañas publicadas' }).getByRole('article', {
        name: 'Prueba del equipo',
      }),
    ).toBeVisible();

    // Carla la ve y la juega desde la primera misión.
    await page.goto(`/?equipo&como=${CARLA}`);
    const mine = page.getByRole('region', { name: 'La campaña' });
    const card = mine.getByRole('article', { name: 'Prueba del equipo' });
    await expect(card.getByText('Para que la jueguen')).toBeVisible();
    await expect(card.getByLabel('Desde qué misión jugar «Prueba del equipo»')).toHaveValue('0');
    await card.getByRole('button', { name: 'Jugar «Prueba del equipo»' }).click();
    await page.getByRole('button', { name: 'Toca para empezar la misión 1' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
    await expect(page.locator('#game')).toHaveAttribute('data-map', 'el-valle');

    // Del menú, de vuelta al panel del equipo.
    await page
      .getByRole('dialog', { name: 'El valle' })
      .getByRole('button', { name: 'Empezar' })
      .click();
    await page.getByRole('button', { name: 'Menú' }).click();
    await page.getByRole('button', { name: 'Volver al equipo' }).click();
    await expect(mine.getByRole('article', { name: 'Prueba del equipo' })).toBeVisible();
  });
});
