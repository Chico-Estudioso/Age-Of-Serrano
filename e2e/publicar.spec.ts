import { expect, type Page, test } from '@playwright/test';
import { readZip } from '../src/editor/zip';
import { beep } from './helpers';

/**
 * «Publicar en el juego» (docs/PUBLICAR.md) en el propio ordenador: el panel
 * compara, pide confirmación y sube a la nube de mentira (en el navegador). Lo
 * que hace después el robot está en `tests/campaigns-publish.test.ts`.
 */

const CLOUD = 'age-of-serrano/equipo-local';

async function copyExample(page: Page): Promise<void> {
  await page.goto('/?admin=campanas');
  await page.getByText('Campañas del juego').click();
  await page.getByRole('button', { name: 'Copiar «Campaña de ejemplo» a mis campañas' }).click();
  await expect(page.getByRole('status')).toContainText('Copiada a tus campañas');
}

type Doc = Record<string, string | number | { bytes: string }>;
const cloud = (page: Page) =>
  page.evaluate(
    (key) => JSON.parse(localStorage.getItem(key) ?? '{}') as Record<string, Doc>,
    CLOUD,
  );

test.describe('publicar en el juego', () => {
  test.beforeEach(() => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el panel se prueba en escritorio');
  });

  test('enseña lo que cambia, lo sube y dice cómo va', async ({ page }) => {
    const asked: string[] = [];
    let answer = false;
    page.on('dialog', (dialog) => {
      asked.push(dialog.message());
      void (answer ? dialog.accept() : dialog.dismiss());
    });
    await copyExample(page);

    // Una voz para la primera línea.
    await page.getByRole('navigation').getByRole('button', { name: /Audio/ }).click();
    const lines = page.getByRole('list', { name: 'Líneas' });
    await lines
      .getByLabel(/^Subir la voz/)
      .first()
      .setInputFiles({ name: 'voz.wav', mimeType: 'audio/wav', buffer: beep() });
    await expect(page.getByRole('status')).toContainText('Voz guardada');

    // Si dices que no, no se sube nada.
    await page
      .getByRole('navigation')
      .getByRole('button', { name: /Campañas/ })
      .click();
    const publish = page.getByRole('button', { name: 'Publicar «Campaña de ejemplo» en el juego' });
    await publish.click();
    await expect(page.getByRole('status')).toHaveText('No se ha publicado nada.');
    expect(asked[0]).toContain('¿Publicar «Campaña de ejemplo» en el juego, para todo el mundo?');
    expect(asked[0]).toContain('La llegada');
    expect(asked[0]).toContain('• 1 voz nueva');
    expect(asked[0]).toContain('es público');
    expect(await cloud(page)).toEqual({});

    answer = true;
    await publish.click();
    await expect(page.getByRole('status')).toContainText(
      'Enviado: «Campaña de ejemplo» se publica sola en un rato.',
    );
    const docs = await cloud(page);
    const sheet = docs['publicaciones/juego']!;
    expect(sheet).toMatchObject({ campana: 'ejemplo', nombre: 'Campaña de ejemplo', partes: 1 });
    const media = JSON.parse(String(sheet.medios)) as [string, string, number][];
    expect(media).toHaveLength(1);
    expect(Object.keys(docs)).toContain(`medios/${media[0]![1]}`);
    const { bytes } = docs['publicaciones/juego/partes/0']!.datos as { bytes: string };
    const names = (await readZip(Buffer.from(bytes, 'base64'))).map((e) => e.name);
    expect(names).toEqual(expect.arrayContaining(['campana.json', 'mapas/la-llegada.json']));

    // Al volver, sigue diciendo cómo va.
    await page.reload();
    const mine = page.getByRole('listitem').filter({ has: publish });
    await expect(mine).toContainText('Enviada al juego');
    await expect(mine.getByRole('link', { name: 'Que la recoja ya' })).toHaveAttribute(
      'href',
      /actions\/workflows\/publicar\.yml$/,
    );
  });
});
