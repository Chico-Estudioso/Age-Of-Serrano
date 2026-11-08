import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';

/**
 * Las voces del equipo de principio a fin, en el propio ordenador (sin
 * Firebase, todo en el navegador): el autor pide las líneas de un personaje,
 * la colaboradora sube su audio y lo envía, y el autor lo escucha y lo acepta.
 * `?equipo&como=<correo>` enseña el panel de esa colaboradora (solo en local).
 */

const ANA = 'ana@ejemplo.com';
const MAP_ID = 'mapa-voces';

/** Una misión del ejemplo con un diálogo de dos líneas de la Jefa, guardada en el editor. */
async function saveMission(page: Page): Promise<void> {
  const base = JSON.parse(
    readFileSync(new URL('../src/data/campaigns/ejemplo/la-llegada.json', import.meta.url), 'utf8'),
  ) as Record<string, unknown>;
  const map = {
    ...base,
    name: 'Prueba de voces',
    characters: [{ id: 'jefa', name: 'Jefa', portrait: null }],
    dialogs: [
      {
        id: 'intro',
        name: 'Intro',
        lines: [
          { character: 'jefa', text: 'Bienvenidos', audio: null },
          { character: 'jefa', text: 'Este es el valle', audio: null },
        ],
      },
    ],
    triggers: [],
    cinematics: [],
  };
  await page.evaluate(
    async ({ id, json, info }) => {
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
      info: { id: MAP_ID, name: 'Prueba de voces', width: 32, height: 32, savedAt: 1 },
    },
  );
}

/** Un WAV de un segundo con un tono (el silencio se recorta). */
function toneWav(): Buffer {
  const rate = 22_050;
  const samples = rate;
  const buffer = Buffer.alloc(44 + samples * 2);
  buffer.write('RIFF', 0);
  buffer.writeUInt32LE(36 + samples * 2, 4);
  buffer.write('WAVE', 8);
  buffer.write('fmt ', 12);
  buffer.writeUInt32LE(16, 16);
  buffer.writeUInt16LE(1, 20);
  buffer.writeUInt16LE(1, 22);
  buffer.writeUInt32LE(rate, 24);
  buffer.writeUInt32LE(rate * 2, 28);
  buffer.writeUInt16LE(2, 32);
  buffer.writeUInt16LE(16, 34);
  buffer.write('data', 36);
  buffer.writeUInt32LE(samples * 2, 40);
  for (let k = 0; k < samples; k++) {
    buffer.writeInt16LE(Math.round(Math.sin((2 * Math.PI * 440 * k) / rate) * 12000), 44 + k * 2);
  }
  return buffer;
}

test.describe('equipo: voces', () => {
  test('pedir, subir y enviar, escuchar y aceptar: la voz entra en la misión', async ({ page }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'la parte del autor es de escritorio');
    page.on('dialog', (dialog) => void dialog.accept());
    await page.goto('/');
    await saveMission(page);

    // El autor invita a Ana con permiso de voces y le pide las líneas de la Jefa.
    await page.goto('/?equipo');
    const panel = page.getByRole('region', { name: 'Equipo', exact: true });
    const invite = page.getByRole('form', { name: 'Invitar' });
    await invite.getByLabel('Correo de Google').fill(ANA);
    await invite.getByLabel('Nombre').fill('Ana');
    await invite.getByRole('button', { name: 'Invitar' }).click();
    await expect(panel.getByRole('status')).toHaveText('Ana ya está en el equipo: voces.');
    const ask = page.getByRole('group', { name: 'Pedir voces' });
    await ask.getByLabel('Misión').selectOption({ label: 'Prueba de voces' });
    await expect(ask.getByLabel('Quién pone voz a Jefa')).toHaveValue(ANA);
    await ask.getByLabel('Notas para Jefa').fill('Con autoridad');
    await ask.getByRole('button', { name: 'Pedir las voces de Jefa' }).click();
    await expect(panel.getByRole('status')).toHaveText('Pedidas 2 líneas a Ana.');
    await expect(ask.getByText('Por grabar · Ana')).toHaveCount(2);

    // Ana ve sus líneas, sube un audio para la primera y la envía.
    await page.goto(`/?equipo&como=${ANA}`);
    const mine = page.getByRole('region', { name: 'Tus voces' });
    await expect(mine.getByText('Te quedan 2 por grabar.', { exact: false })).toBeVisible();
    await expect(mine.getByText('Cómo decirla: Con autoridad').first()).toBeVisible();
    await mine.getByLabel('Archivo de «Bienvenidos»').setInputFiles({
      name: 'bienvenidos.wav',
      mimeType: 'audio/wav',
      buffer: toneWav(),
    });
    await mine.getByRole('button', { name: 'Enviar «Bienvenidos»' }).click();
    await expect(page.getByRole('status')).toHaveText(
      'Enviada: «Bienvenidos». El autor la escuchará.',
    );
    await expect(
      mine.getByRole('article', { name: 'Jefa: Bienvenidos' }).getByText('Para revisar'),
    ).toBeVisible();

    // El autor la escucha y la acepta.
    await page.goto('/?equipo');
    const review = page.getByRole('group', { name: 'Para revisar' });
    await expect(review.getByRole('heading', { name: 'Para revisar (1)' })).toBeVisible();
    await review.getByRole('button', { name: 'Escuchar a Jefa' }).click();
    await expect(review.getByLabel('Voz enviada')).toBeVisible();
    await review.getByRole('button', { name: 'Aceptar la voz de Jefa' }).click();
    await expect(page.getByRole('status')).toHaveText('Aceptada: Jefa, «Bienvenidos».');
    await expect(review.getByRole('heading', { name: 'Para revisar (0)' })).toBeVisible();

    // La voz está en el navegador con el nombre de su línea, y la misión la usa.
    const saved = await page.evaluate(async (id) => {
      const open = (name: string) =>
        new Promise<IDBDatabase>((resolve, reject) => {
          const req = indexedDB.open(name);
          req.onsuccess = () => resolve(req.result);
          req.onerror = () => reject(req.error);
        });
      const get = <T>(db: IDBDatabase, store: string, key: string) =>
        new Promise<T>((resolve) => {
          const req = db.transaction(store).objectStore(store).get(key);
          req.onsuccess = () => resolve(req.result as T);
        });
      const maps = await open('age-of-serrano-mapas');
      const stored = await get<{ json: string }>(maps, 'mapas', id);
      const map = JSON.parse(stored.json) as { dialogs: { lines: { audio: string | null }[] }[] };
      const audio = map.dialogs[0]!.lines[0]!.audio!;
      const files = await open('age-of-serrano-archivos');
      const file = await get<{ blob?: Blob } | undefined>(files, 'archivos', `voces/${audio}.m4a`);
      return { audio, found: file !== undefined };
    }, MAP_ID);
    expect(saved.audio).toBe('prueba-de-voces-intro-01');
    expect(saved.found).toBe(true);

    // Para Ana, ya está aceptada.
    await page.goto(`/?equipo&como=${ANA}`);
    await expect(
      page.getByRole('article', { name: 'Jefa: Bienvenidos' }).getByText('Aceptada'),
    ).toBeVisible();
  });
});
