import { expect, type Page, test } from '@playwright/test';
import { ANA, inviteAna, press, touch } from './equipo-ayuda';
import { toneWav } from './microfono';

/**
 * De quien graba al juego: propone otro texto o manda su voz, al autor le sale
 * en la portada, lo revisa (retoca el texto, aprueba o pide repetir con un
 * mensaje ya escrito) y lo aprobado queda listo para publicar.
 */

/** Los textos de la campaña que el autor tiene en este navegador. */
const authorTexts = (page: Page): Promise<string> =>
  page.evaluate(async () => {
    const db = await new Promise<IDBDatabase>((resolve, reject) => {
      const open = indexedDB.open('age-of-serrano-mapas');
      open.onsuccess = () => resolve(open.result);
      open.onerror = () => reject(open.error);
    });
    const all = await new Promise<{ json: string }[]>((resolve) => {
      const request = db.transaction('mapas').objectStore('mapas').getAll();
      request.onsuccess = () => resolve(request.result as { json: string }[]);
    });
    db.close();
    return all.map((m) => m.json).join('\n');
  });

test.describe('equipo: revisar lo que llega', () => {
  test('proponer otro texto, que el autor conteste, y verlo desde el enlace', async ({ page }) => {
    await inviteAna(page, 'Elma');
    await page.goto(`/?equipo&como=${ANA}`);
    const guide = page.getByRole('group', { name: 'Guía' });
    await press(guide.getByRole('button', { name: 'Saltar la guía' }));
    const mine = page.getByRole('region', { name: 'Tus voces' });
    await press(mine.getByText('Proponer un cambio'));
    await press(mine.getByRole('button', { name: 'Enviar solo la propuesta' }));
    await expect(page.getByRole('status')).toHaveText(
      'Cambia el texto o escribe una nota, y envíala.',
    );
    await mine.getByLabel('Cómo lo dirías tú:').fill('Lo diría de esta otra manera');
    await mine.getByLabel('Algo que decirle al autor').fill('Me sale más natural');
    await press(mine.getByRole('button', { name: 'Enviar solo la propuesta' }));
    await expect(page.getByRole('status')).toHaveText(
      'Propuesta enviada al autor. Cuando te conteste, lo verás en esta línea.',
    );
    await expect(mine.getByText('Tu propuesta (el autor aún no ha contestado)')).toBeVisible();

    // Al autor le sale en la portada.
    await page.goto('/');
    await press(page.getByRole('button', { name: 'Tienes 1 cosa del equipo por revisar' }));
    const review = page.getByRole('group', { name: 'Para revisar' });
    const card = review.getByRole('article');
    await expect(card.getByText('«Lo diría de esta otra manera»')).toBeVisible();
    await expect(card.getByText('Me sale más natural')).toBeVisible();
    await expect(card.getByLabel('Así quedará escrita en el juego:')).toHaveValue(
      'Lo diría de esta otra manera',
    );
    await press(card.getByRole('button', { name: 'No cambiar el texto de Elma' }));
    await card.getByLabel('Qué le contestas:').fill('Elma habla más seco');
    await press(card.getByRole('button', { name: 'Contestar', exact: true }));
    await expect(page.getByRole('status')).toHaveText(
      'Contestado a Ana: lo verá al lado de la línea.',
    );
    await expect(review.getByRole('heading', { name: 'Para revisar (0)' })).toBeVisible();

    await page.goto(`/?equipo&como=${ANA}`);
    await expect(mine.getByText('El autor te contesta: Elma habla más seco')).toBeVisible();
    await expect(mine.getByText('Proponer un cambio')).toBeVisible();
  });

  test('una voz con otro texto: aprobarla retocada y llevarla al juego', async ({ page }) => {
    test.skip(touch(), 'el WebKit de las pruebas no descodifica audio');
    const lines = await inviteAna(page, 'Elma');
    await page.goto(`/?equipo&como=${ANA}`);
    await page.getByRole('button', { name: 'Saltar la guía' }).click();
    const mine = page.getByRole('region', { name: 'Tus voces' });
    const send = async (left: number) => {
      await mine.getByLabel(/^Archivo de/).setInputFiles({
        name: 'elma.wav',
        mimeType: 'audio/wav',
        buffer: toneWav(),
      });
      await mine.getByRole('button', { name: /^Enviar «.*» al autor$/ }).click();
      await expect(page.getByRole('status')).toHaveText(
        `Enviada al autor para que la revise. Te quedan ${left}.`,
      );
    };
    await mine.getByText('Proponer un cambio').click();
    await mine.getByLabel('Cómo lo dirías tú:').fill('Lo diría de esta otra manera');
    await send(lines - 1);
    await send(lines - 2);

    await page.goto('/');
    await page.getByRole('button', { name: 'Tienes 2 cosas del equipo por revisar' }).click();
    const review = page.getByRole('group', { name: 'Para revisar' });
    const first = review.getByRole('article').first();
    await first.getByRole('button', { name: 'Escuchar a Elma' }).click();
    await expect(first.getByLabel('Voz enviada')).toBeVisible();
    await first.getByLabel('Así quedará escrita en el juego:').fill('Lo digo a mi manera');
    await first.getByRole('button', { name: 'Aprobar la voz de Elma' }).click();
    await expect(page.getByRole('status')).toHaveText('Aprobada: Elma, «Lo digo a mi manera».');
    await expect(review.getByRole('heading', { name: 'Para revisar (1)' })).toBeVisible();

    // La otra, a repetir: el mensaje para avisar a Ana lleva a esa línea.
    await first.getByRole('button', { name: 'Pedir que repita la voz de Elma' }).click();
    await first.getByLabel(/^¿Qué hay que cambiar\?/).fill('Un poco más bajo');
    await first.getByRole('button', { name: 'Pedir que la repita' }).click();
    await expect(review.getByRole('heading', { name: 'Para revisar (0)' })).toBeVisible();
    const text = await review.getByLabel('Mensaje para Ana', { exact: true }).inputValue();
    expect(text).toContain('Un poco más bajo');
    const link = /\/\?equipo&voz=(\S+)$/.exec(text)?.[1];
    expect(link).toBeTruthy();
    await expect(
      review.getByRole('link', { name: 'Abrir el mensaje para Ana en WhatsApp' }),
    ).toHaveAttribute('href', /^https:\/\/wa\.me\/\?text=/);

    // Lo aprobado, al panel: sin copia de la campaña en este navegador, se hace sola.
    await expect(
      review.getByText('1 línea aprobada que aún no está en el juego de todos.'),
    ).toBeVisible();
    await review.getByRole('button', { name: 'Llevarla al juego' }).click();
    await expect(
      page.getByRole('button', { name: 'Publicar «Durotan» en el juego' }),
    ).toBeVisible();
    expect(await authorTexts(page)).toContain('Lo digo a mi manera');

    await page.goto(`/?equipo&voz=${link}&como=${ANA}`);
    await expect(mine.getByText('El autor te pide repetirla: Un poco más bajo')).toBeVisible();
  });
});
