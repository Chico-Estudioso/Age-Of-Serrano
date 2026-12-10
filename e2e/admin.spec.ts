import { readFileSync } from 'node:fs';
import { expect, type Page, test } from '@playwright/test';
import { readZip } from '../src/editor/zip';

/**
 * El panel de administrador (`?admin`, docs/PANEL_ADMIN.md), en el propio
 * ordenador (localhost: el autor), con todo guardado en el navegador.
 */

const ALDEA = readFileSync(new URL('../src/data/maps/aldea-tomada.json', import.meta.url));

/** Medio segundo de pitido en WAV mono (una voz cualquiera para subir). */
function beep(): Buffer {
  const rate = 22_050;
  const frames = rate / 2;
  const wav = Buffer.alloc(44 + frames * 2);
  wav.write('RIFF', 0);
  wav.writeUInt32LE(36 + frames * 2, 4);
  wav.write('WAVEfmt ', 8);
  wav.writeUInt32LE(16, 16);
  wav.writeUInt16LE(1, 20);
  wav.writeUInt16LE(1, 22);
  wav.writeUInt32LE(rate, 24);
  wav.writeUInt32LE(rate * 2, 28);
  wav.writeUInt16LE(2, 32);
  wav.writeUInt16LE(16, 34);
  wav.write('data', 36);
  wav.writeUInt32LE(frames * 2, 40);
  for (let k = 0; k < frames; k++) {
    wav.writeInt16LE(Math.round(8000 * Math.sin((2 * Math.PI * 440 * k) / rate)), 44 + k * 2);
  }
  return wav;
}

function section(page: Page, name: string) {
  return page.getByRole('navigation', { name: 'Apartados del panel' }).getByRole('button', {
    name: new RegExp(`^${name}`),
  });
}

async function importAldea(page: Page): Promise<void> {
  await section(page, 'Niveles').click();
  await page.getByLabel('Importar…', { exact: true }).setInputFiles({
    name: 'aldea-tomada.json',
    mimeType: 'application/json',
    buffer: ALDEA,
  });
  await expect(page.getByRole('status')).toHaveText('Mapa importado: «La aldea tomada».');
}

test.describe('panel de administrador', () => {
  test.beforeEach(({ page }) => {
    page.on(
      'dialog',
      (dialog) =>
        void (dialog.type() === 'prompt' ? dialog.accept('La aldea liberada') : dialog.accept()),
    );
  });

  test('en el iPad se abre desde la portada, sin editor', async ({ page }) => {
    test.skip(!test.info().project.use.hasTouch, 'solo en el perfil táctil');
    await page.goto('/');
    await page.getByRole('button', { name: 'Panel de administrador' }).tap();
    await expect(page.getByRole('heading', { name: 'Panel de administrador' })).toBeVisible();
    await section(page, 'Niveles').tap();
    await expect(page.getByRole('heading', { name: 'Niveles', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Abrir el editor' })).toHaveCount(0);
  });

  test.describe('en el ordenador', () => {
    test.skip(({ hasTouch }) => Boolean(hasTouch), 'el editor es de escritorio');

    test('importar, duplicar, renombrar, exportar y borrar mapas', async ({ page }) => {
      await page.goto('/');
      await page.getByRole('button', { name: 'Panel de administrador' }).click();
      await expect(page).toHaveURL(/\?admin=$/);
      await expect(page.getByRole('heading', { name: 'Inicio' })).toBeVisible();

      await importAldea(page);
      const maps = page.getByRole('list', { name: 'Tus mapas' });
      await expect(maps.getByRole('listitem')).toHaveCount(1);
      await expect(maps).toContainText('Misión · 3 cinemáticas · 2 diálogos');
      await expect(maps).toContainText('Se puede jugar');

      await maps.getByLabel('Más acciones de La aldea tomada').click();
      await maps.getByRole('button', { name: 'Duplicar' }).click();
      await expect(page.getByRole('status')).toHaveText(
        '«La aldea tomada» duplicado como «La aldea tomada (copia)».',
      );
      await expect(maps.getByRole('listitem')).toHaveCount(2);

      const download = page.waitForEvent('download');
      await maps.getByLabel('Más acciones de La aldea tomada (copia)').click();
      await maps.getByRole('button', { name: 'Exportar JSON' }).click();
      expect((await download).suggestedFilename()).toBe('la-aldea-tomada-copia.json');

      await maps.getByLabel('Más acciones de La aldea tomada (copia)').click();
      await maps.getByRole('button', { name: 'Renombrar…' }).click();
      await expect(page.getByRole('status')).toHaveText('Ahora se llama «La aldea liberada».');

      await maps.getByLabel('Más acciones de La aldea liberada').click();
      await maps.getByRole('button', { name: 'Borrar…' }).click();
      await expect(page.getByRole('status')).toHaveText('«La aldea liberada» borrado.');
      await expect(maps.getByRole('listitem')).toHaveCount(1);

      // Un mapa del juego se copia a los tuyos.
      await page.getByText('Mapas del juego').click();
      await page.getByRole('button', { name: 'Copiar «Prueba» a mis mapas' }).click();
      await expect(page.getByRole('status')).toHaveText(
        'Copiado a tus mapas como «Prueba (copia)».',
      );
      await page.getByPlaceholder('Buscar por nombre').fill('prue');
      await expect(maps.getByRole('listitem')).toHaveCount(1);
      await expect(maps).toContainText('Prueba (copia)');
    });

    test('las líneas sin voz se graban o se suben y entran en su mapa', async ({ page }) => {
      await page.goto('/?admin');
      await importAldea(page);
      await expect(section(page, 'Audio')).toContainText('17');

      await section(page, 'Cinemáticas').click();
      await expect(
        page.getByRole('list', { name: 'Cinemáticas de La aldea tomada' }).getByRole('listitem'),
      ).toHaveCount(3);

      await section(page, 'Audio').click();
      await page.getByLabel('Qué líneas').selectOption('sin-voz');
      const lines = page.getByRole('list', { name: 'Líneas' });
      await expect(lines.getByRole('listitem')).toHaveCount(17);
      const first = lines.getByRole('listitem').first();
      await expect(first).toContainText('Solo subtítulo');
      await first.getByLabel('Subir la voz de Narrador').setInputFiles({
        name: 'narrador.wav',
        mimeType: 'audio/wav',
        buffer: beep(),
      });
      await expect(page.getByRole('status')).toContainText('Voz guardada: Narrador');
      await expect(lines.getByRole('listitem')).toHaveCount(16);
      await expect(section(page, 'Audio')).toContainText('16');
      const files = page.getByRole('list', { name: 'Archivos en este navegador' });
      await expect(files).toContainText(/voces\/la-aldea-tomada-.+-01\.m4a/);
      await expect(files).toContainText('Voz (WAV)');
      await expect(files).toContainText('La usa: La aldea tomada');

      // La voz queda en el mapa: con voz, y en su paquete.
      await page.getByLabel('Qué líneas').selectOption('con-voz');
      await expect(lines.getByRole('listitem')).toHaveCount(1);
      await expect(lines).toContainText('Con voz');
      await section(page, 'Niveles').click();
      const download = page.waitForEvent('download');
      await page.getByLabel('Más acciones de La aldea tomada').click();
      await page.getByRole('button', { name: 'Exportar paquete (ZIP)' }).click();
      const file = await download;
      const zip = Buffer.concat(await (await file.createReadStream()).toArray());
      const names = (await readZip(new Uint8Array(zip))).map((e) => e.name);
      expect(names.some((n) => /^voces\/la-aldea-tomada-.+-01\.wav$/.test(n))).toBe(true);
    });

    test('la copia de seguridad se lleva todo a otro navegador', async ({ page, browser }) => {
      await page.goto('/?admin');
      await importAldea(page);
      await section(page, 'Inicio').click();
      const download = page.waitForEvent('download');
      await page.getByRole('button', { name: 'Exportar todo (ZIP)' }).click();
      const file = await download;
      expect(file.suggestedFilename()).toMatch(/^age-of-serrano-copia-\d{4}-\d{2}-\d{2}\.zip$/);
      const zip = Buffer.concat(await (await file.createReadStream()).toArray());

      const other = await browser.newContext({ viewport: page.viewportSize()! });
      const there = await other.newPage();
      there.on('dialog', (dialog) => void dialog.accept());
      await there.goto('/?admin');
      await expect(there.getByRole('heading', { name: 'Inicio' })).toBeVisible();
      await there.getByLabel('Importar una copia…').setInputFiles({
        name: file.suggestedFilename(),
        mimeType: 'application/zip',
        buffer: zip,
      });
      await expect(there.getByRole('status')).toHaveText(
        'Copia importada: 1 mapa, 0 campañas y 0 archivos.',
      );
      await section(there, 'Niveles').click();
      await expect(there.getByRole('list', { name: 'Tus mapas' })).toContainText('La aldea tomada');
      await other.close();
    });

    test('lo que se abre desde el panel vuelve a él: el editor y la prueba', async ({ page }) => {
      await page.goto('/?admin=niveles');
      await page.getByText('Mapas del juego').click();
      await page.getByRole('button', { name: 'Copiar «Prueba» a mis mapas' }).click();
      await expect(page.getByRole('status')).toHaveText(
        'Copiado a tus mapas como «Prueba (copia)».',
      );

      await page.getByRole('button', { name: 'Editar «Prueba (copia)»' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
      await expect(page.locator('.editor-name input')).toHaveValue('Prueba (copia)');
      await expect(page.locator('.editor-saved')).toHaveText('Guardado');
      await page.getByRole('button', { name: 'Salir' }).click();
      await expect(page).toHaveURL(/\?admin=niveles$/);
      await expect(page.getByRole('heading', { name: 'Niveles', exact: true })).toBeVisible();

      await page.getByRole('button', { name: 'Probar «Prueba (copia)»' }).click();
      await page.getByRole('button', { name: 'Toca para probar el mapa' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-scene', 'partida');
      await page.getByRole('button', { name: 'Menú' }).click();
      await page.getByRole('button', { name: 'Volver al panel' }).click();
      await expect(page).toHaveURL(/\?admin=niveles$/);
      await expect(page.getByRole('heading', { name: 'Niveles', exact: true })).toBeVisible();

      // Desde la portada, el editor vuelve a la portada como siempre.
      await page.getByRole('button', { name: 'Volver a la portada' }).click();
      await page.getByRole('button', { name: 'Editor de niveles' }).click();
      await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
      await page.getByRole('button', { name: 'Salir' }).click();
      await expect(page.getByRole('button', { name: 'Toca para empezar' })).toBeVisible();
    });
  });
});
