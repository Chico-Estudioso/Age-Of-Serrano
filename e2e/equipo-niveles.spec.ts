import { expect, test } from '@playwright/test';

/**
 * Los niveles del equipo de principio a fin, en el propio ordenador (sin
 * Firebase, todo en el navegador): el autor encarga una misión, el colaborador
 * la abre en el editor, la cambia, la guarda y la envía, y el autor la acepta.
 * `?equipo&como=<correo>` enseña el panel de ese colaborador (solo en local).
 */

const BRUNO = 'bruno@ejemplo.com';

test.describe('equipo: niveles', () => {
  test('encargar, hacer en el editor, enviar y aceptar: la misión llega al editor del autor', async ({
    page,
  }) => {
    test.skip(Boolean(test.info().project.use.hasTouch), 'el editor es de escritorio');
    page.on(
      'dialog',
      (dialog) =>
        void (dialog.type() === 'prompt' ? dialog.accept('Ya está el puerto') : dialog.accept()),
    );

    // El autor invita a Bruno con permiso de niveles y le encarga una misión nueva.
    await page.goto('/?equipo');
    const panel = page.getByRole('region', { name: 'Equipo', exact: true });
    const invite = page.getByRole('form', { name: 'Invitar' });
    await invite.getByLabel('Correo de Google').fill(BRUNO);
    await invite.getByLabel('Nombre').fill('Bruno');
    await invite.getByLabel('Voces (nuevo)').uncheck();
    await invite.getByLabel('Niveles (nuevo)').check();
    await invite.getByRole('button', { name: 'Invitar' }).click();
    await expect(panel.getByRole('status')).toHaveText('Bruno ya está en el equipo: niveles.');
    const assign = page.getByRole('form', { name: 'Encargar un nivel' });
    await assign.getByLabel('Nombre de la misión').fill('El puerto');
    await assign.getByLabel('Notas del nivel').fill('Una bahía con barcos enemigos');
    await assign.getByRole('button', { name: 'Encargar' }).click();
    await expect(panel.getByRole('status')).toHaveText('Encargada «El puerto» a Bruno.');

    // Bruno lo abre en el editor, le cambia el nombre y lo guarda.
    await page.goto(`/?equipo&como=${BRUNO}`);
    const mine = page.getByRole('region', { name: 'Tus niveles' });
    await expect(
      mine.getByText('Lo que pide el autor: Una bahía con barcos enemigos'),
    ).toBeVisible();
    await mine.getByRole('button', { name: 'Abrir «El puerto» en el editor' }).click();
    await expect(page.locator('body')).toHaveAttribute('data-scene', 'editor');
    const name = page.locator('.editor-name input');
    await expect(name).toHaveValue('El puerto');
    await name.fill('El puerto grande');
    await name.press('Tab');
    await page.keyboard.press('Control+s');
    await expect(page.getByText('Guardado', { exact: true })).toBeVisible();

    // De vuelta en el panel, lo envía con un mensaje.
    await page.goto(`/?equipo&como=${BRUNO}`);
    await expect(
      mine.getByText('Tu copia en el editor: guardada el', { exact: false }),
    ).toBeVisible();
    await mine.getByRole('button', { name: 'Enviar «El puerto» al autor' }).click();
    await expect(page.getByRole('status')).toHaveText('Enviada al autor: «El puerto».');
    await expect(mine.getByText('Para revisar')).toBeVisible();

    // El autor lo ve, con el mensaje, y lo acepta: queda en su editor.
    await page.goto('/?equipo');
    const list = page.getByRole('group', { name: 'Niveles encargados' });
    const card = list.getByRole('article', { name: 'El puerto' });
    await expect(card.getByText('«Ya está el puerto»')).toBeVisible();
    await card.getByRole('button', { name: 'Aceptar «El puerto»' }).click();
    await expect(page.getByRole('status')).toHaveText(
      'Aceptada «El puerto»: ya está en tu editor.',
    );
    await expect(card.getByText('Aceptado')).toBeVisible();
    const names = await page.evaluate(async () => {
      const db = await new Promise<IDBDatabase>((resolve, reject) => {
        const req = indexedDB.open('age-of-serrano-mapas');
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => reject(req.error);
      });
      return new Promise<string[]>((resolve) => {
        const req = db.transaction('fichas').objectStore('fichas').getAll();
        req.onsuccess = () => resolve((req.result as { name: string }[]).map((m) => m.name));
      });
    });
    // La copia de Bruno y la aceptada (en el mismo navegador, porque es el propio ordenador).
    expect(names.filter((n) => n === 'El puerto grande')).toHaveLength(2);
  });
});
